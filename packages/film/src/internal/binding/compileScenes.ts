import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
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
import type { IReportRead } from "./IReportRead";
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
): readonly (INode | null)[] {
  // The parent identifies the whole prefix. Collect all demand before choosing
  // motion or full compilation, regardless of how a shot described that prefix.
  const first = new Map<string, IPlan>();
  const linked = new Map<IBinding.IEarlierNode, IPlan>();
  const order: IPlan[] = [];
  function admit(
    earlier: IPlan | null,
    scene: IBinding.IEarlier["scene"],
    staging: IBinding.IEarlier["staging"],
    at: IBinding.IEarlier["at"] | undefined,
  ): IPlan {
    const siblings = earlier?.later ?? first;
    // This short local key is the complete owner and bound, including
    // occurrence passes and signed zero. It never encodes a predecessor.
    const key = AutoMovieGeometryPlainContentOperations.encodePlainContent([eachOwner(scene), eachOwner(staging), at]).bytes.join(",");
    const known = siblings.get(key);
    if (known) return known;
    const plan: IPlan = { earlier, later: new Map(), staging, at, full: false };
    order.push(plan);
    siblings.set(key, plan);
    return plan;
  }
  function visit(end: IBinding.IEarlierNode): IPlan {
    const steps: IBinding.IEarlierNode[] = [];
    let node: IBinding.IEarlierNode | null = end;
    while (node && !linked.has(node)) {
      steps.push(node);
      node = node.earlier;
    }
    let parent: IPlan | null = node && linked.get(node)!;
    while (steps.length) {
      const step = steps.pop()!;
      parent = admit(parent, step.scene, step.staging, step.at);
      linked.set(step, parent);
    }
    return parent!;
  }
  const selected = shots.map((shot, index): IPlan | null => {
    if (!shot) return null;
    let plan: IPlan;
    if (shot.chain) plan = visit(shot.chain);
    else {
      let parent: IPlan | null = null;
      const row = shot.before;
      for (let i = row.length - 1; i >= 0; --i)
        parent = admit(parent, row[i]!.scene, row[i]!.staging, row[i + 1]?.at);
      plan = admit(parent, shot.scene, shot.staging.selection, row[0]?.at);
    }
    if (modes?.[index] !== "clock") plan.full = true;
    return plan;
  });
  for (const plan of order)
    plan.value = compileScene(request, plan.staging, plan.earlier?.value ?? null, plan.at, plan.full);
  return selected.map((plan) => plan?.value ?? null);
}

interface IPlan {
  readonly earlier: IPlan | null;
  readonly later: Map<string, IPlan>;
  readonly staging: IBinding.IEarlier["staging"];
  readonly at: IBinding.IEarlier["at"] | undefined;
  full: boolean;
  value?: INode;
}

interface INode extends ICompiledScene {
  readonly earlier: INode | null;
  readonly direct: readonly IAutoMovieCompilerDependency[];
}

/** Materialize just the requested chain, in the order of its reads. */
function dependenciesOf(scene: INode): readonly IAutoMovieCompilerDependency[] {
  const rows: IAutoMovieCompilerDependency[] = [];
  for (let node: INode | null = scene; node; node = node.earlier)
    for (let i = node.direct.length - 1; i >= 0; --i)
      rows.push(node.direct[i]!);
  return rows.reverse();
}

/** @param at The moment of the earlier scene at which this one begins. */
function compileScene(
  request: Pick<IAutoMovieCompilerRequest, "staging" | "trace">,
  staging: IAutoMovieCompilerSelection<"staging">,
  earlier: INode | null,
  at: IBinding.IEarlier["at"] | undefined,
  needsReport: boolean,
): INode {
  let handoffReport: IReportRead | undefined;
  const direct: IAutoMovieCompilerDependency[] = [];
  function onReport(): void {
    if (!earlier?.reportRead) return;
    handoffReport = earlier.reportRead;
    direct.push(handoffReport.dependency);
  }
  const faults: ICompiledScene["faults"][number][] = [];
  const before: IAutoMovieStagingCompilation | null = earlier &&
    earlier.result.value;
  const asked: IAutoMovieCompilerStaging.IRequest = {
    staging,
    ...(earlier && before && at && {
      continues: {
        motion: before.motion,
        second: secondOf(earlier, before, at, faults, onReport),
      },
    }),
  };

  const hasEarlierFindings = earlier !== null && (
    earlier.hasEarlierFindings === true || !earlier.result.success ||
    !!earlier.result.warnings?.length || faults.length > 0 ||
    (handoffReport !== undefined &&
      (!handoffReport.value.success || !!handoffReport.value.warnings?.length))
  );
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
    direct.push(traced.dependency);
    let read: IReportRead | undefined;
    const readReport = (): Pick<IAutoMovieStagingReport, "statements"> | null => {
      if (typeof request.staging.report !== "function") return null;
      read ??= traceRequest(request, () => request.staging.report(asked));
      return read.value.value;
    };
    return {
      staging,
      asked,
      result,
      readReport,
      get reportRead() { return read; },
      earlier,
      hasEarlierFindings,
      direct,
      handoffReport,
      get dependencies() { return dependenciesOf(this); },
      faults,
    };
  }
  const traced = traceRequest(request, () => request.staging.compile(asked));
  direct.push(traced.dependency);
  return {
    staging,
    asked,
    result: traced.value,
    earlier,
    hasEarlierFindings,
    direct,
    handoffReport,
    get dependencies() { return dependenciesOf(this); },
    faults,
  };
}

function secondOf(
  earlier: ICompiledScene,
  compiled: IAutoMovieStagingCompilation,
  bound: IBinding.IEarlier["at"],
  faults: ICompiledScene["faults"][number][],
  onReport: () => void,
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
    (moment): IFilmResult<number> => stagedBound(compiled, moment, earlier, onReport),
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
