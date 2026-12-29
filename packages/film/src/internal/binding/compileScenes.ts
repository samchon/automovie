import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import type { IRatio } from "../edit-clock/IRatio";
import { displayTime } from "../edit-clock/displayTime";
import { stagedBound } from "../staged/stagedBound";
import type { IBinding } from "./IBinding";
import type { ICompiledScene } from "./ICompiledScene";
import type { IFilmResult } from "./IFilmResult";
import { eachOwner } from "./eachOwner";
import { resolveBound } from "./resolveBound";
import { traceRequest } from "./traceRequest";

const EMPTY_REPORT: IAutoMovieStagingReport = {
  type: "staging-report",
  statements: [],
} as unknown as IAutoMovieStagingReport;

/**
 * Compile the scenes of some shots and those that went before them, each once and
 * the first one first.
 *
 * A moment that nothing reaches is a fault, and the scene goes on from the end of
 * the earlier one. After a scene without a motion the next begins as it is declared.
 *
 * @returns The scene of each shot in the order of the shots. Null for null.
 */
export function compileScenes(
  request: Pick<IAutoMovieCompilerRequest, "staging" | "trace">,
  shots: readonly (Pick<IBinding.IProjected, "scene" | "staging" | "before" | "chain"> | null)[],
  modes?: readonly ("full" | "clock")[],
): readonly (ICompiledScene | null)[] {
  // Record which full scene-chain paths require an eager staging report.
  const fullNodes: Set<IBinding.IEarlierNode> = new Set();
  const fullPaths: Set<string> = new Set();
  for (let s: number = 0; s < shots.length; ++s) {
    const shot = shots[s];
    if (!shot || (modes?.[s] ?? "full") !== "full") continue;
    if (shot.chain !== undefined) {
      fullNodes.add(shot.chain);
      continue;
    }
    let chainKey: string = "";
    for (let i: number = shot.before.length - 1; i >= 0; --i)
      chainKey = `${chainKey}\0${JSON.stringify(eachOwner(shot.before[i]!.scene))}`;
    chainKey = `${chainKey}\0${JSON.stringify(eachOwner(shot.scene))}`;
    fullPaths.add(chainKey);
  }
  // The scenes that went before decide how a scene begins, so its place in the tree is known by the whole row.
  const first: Map<string, INode> = new Map();
  const compiledByNode: Map<IBinding.IEarlierNode, INode> = new Map();
  function compileLinked(node: IBinding.IEarlierNode): INode {
    const hit: INode | undefined = compiledByNode.get(node);
    if (hit !== undefined) return hit;
    const earlier: INode | null =
      node.earlier === null ? null : compileLinked(node.earlier);
    const known: Map<string, INode> = earlier ? earlier.later : first;
    let compiled: INode | undefined = known.get(node.key);
    if (!compiled) {
      compiled = {
        ...compileScene(
          request,
          node.staging,
          earlier,
          node.at,
          fullNodes.has(node),
        ),
        later: new Map(),
      };
      known.set(node.key, compiled);
    }
    compiledByNode.set(node, compiled);
    return compiled;
  }
  return shots.map((shot): ICompiledScene | null => {
    if (!shot) return null;
    if (shot.chain !== undefined) return compileLinked(shot.chain);
    const row: readonly Pick<IBinding.IEarlier, "scene" | "staging">[] = [
      { scene: shot.scene, staging: shot.staging.selection },
      ...shot.before,
    ];
    let chainKey: string = "";
    return row.reduceRight<INode | null>((earlier, { scene, staging }, i) => {
      const known: Map<string, INode> = earlier ? earlier.later : first;
      const key: string = JSON.stringify(eachOwner(scene));
      chainKey = `${chainKey}\0${key}`;
      let node: INode | undefined = known.get(key);
      if (!node) {
        node = {
          ...compileScene(
            request,
            staging,
            earlier,
            shot.before[i]?.at,
            fullPaths.has(chainKey),
          ),
          later: new Map(),
        };
        known.set(key, node);
      }
      return node;
    }, null);
  });
}

interface INode extends ICompiledScene {
  /** The scenes that go on from it, by their owners. */
  readonly later: Map<string, INode>;
}

/** @param at The moment of the earlier scene at which this one begins. */
function compileScene(
  request: Pick<IAutoMovieCompilerRequest, "staging" | "trace">,
  staging: IAutoMovieCompilerSelection<"staging">,
  earlier: ICompiledScene | null,
  at: IBinding.IEarlier["at"] | undefined,
  needsReport: boolean,
): ICompiledScene {
  const faults: ICompiledScene["faults"][number][] = [];
  const before: IAutoMovieStagingCompilation | null = earlier &&
    earlier.result.value;
  const asked: IAutoMovieCompilerStaging.IRequest = {
    staging,
    ...(earlier && before && at && {
      continues: {
        motion: before.motion,
        second: secondOf(earlier, before, at, faults),
      },
    }),
  };
  const priorDeps: readonly IAutoMovieCompilerDependency[] =
    earlier?.dependencies ?? [];
  if (!needsReport && typeof request.staging.motion === "function") {
    const traced = traceRequest(request, () => request.staging.motion(asked));
    const motionResult = traced.value;
    const result: ReturnType<IAutoMovieCompilerStaging["compile"]> =
      motionResult.success
        ? {
            ...motionResult,
            value: { motion: motionResult.value, report: EMPTY_REPORT },
          }
        : {
            ...motionResult,
            value:
              motionResult.value === null
                ? null
                : { motion: motionResult.value, report: EMPTY_REPORT },
          };
    let cachedReport: Pick<IAutoMovieStagingReport, "statements"> | null | undefined;
    const readReport = (): Pick<IAutoMovieStagingReport, "statements"> | null => {
      if (cachedReport !== undefined) return cachedReport;
      if (typeof request.staging.report !== "function") {
        cachedReport = null;
        return cachedReport;
      }
      const reported = request.staging.report(asked);
      for (const finding of [
        ...(reported.success ? [] : reported.errors),
        ...(reported.warnings ?? []),
      ]) {
        faults.push({
          value: finding.value,
          expected: finding.expected,
          reason: finding.reason,
          fix: finding.fix,
        });
      }
      cachedReport = reported.value ?? null;
      return cachedReport;
    };
    return {
      staging,
      asked,
      result,
      readReport,
      earlier,
      dependencies: [...priorDeps, traced.dependency],
      faults,
    };
  }
  const traced = traceRequest(request, () => request.staging.compile(asked));
  return {
    staging,
    asked,
    result: traced.value,
    earlier,
    dependencies: [...priorDeps, traced.dependency],
    faults,
  };
}

function secondOf(
  earlier: ICompiledScene,
  compiled: IAutoMovieStagingCompilation,
  bound: IBinding.IEarlier["at"],
  faults: ICompiledScene["faults"][number][],
): number {
  const { end } = compiled.motion.interval;
  function tell(expected: string, reason: string, fix: string): void {
    faults.push({
      value: bound,
      expected,
      reason: `${reason} The scene goes on from the end of the earlier one, at ${end} s.`,
      fix,
    });
  }
  const time: IRatio | null = resolveBound(
    bound,
    (moment): IFilmResult<number> => stagedBound(compiled, moment, earlier),
    (errors): void => {
      for (const { expected, reason, fix } of errors)
        tell(expected, reason, fix);
    },
  );
  if (time) return displayTime(time);
  if (!faults.length) tell(
    "A second, a frame or a moment of the earlier scene",
    "Invalid or unrepresentable film instant.",
    "State a second or a frame of at least 0, or a declared moment.",
  );
  return end;
}
