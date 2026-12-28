import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { IRatio } from "../edit-clock/IRatio";
import { displayTime } from "../edit-clock/displayTime";
import { stagedBound } from "../staged/stagedBound";
import type { IBinding } from "./IBinding";
import type { ICompiledScene } from "./ICompiledScene";
import type { IFilmResult } from "./IFilmResult";
import { eachOwner } from "./eachOwner";
import { resolveBound } from "./resolveBound";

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
  request: Pick<IAutoMovieCompilerRequest, "staging">,
  shots: readonly (Pick<IBinding.IProjected, "scene" | "staging" | "before"> | null)[],
): readonly (ICompiledScene | null)[] {
  // The scenes that went before decide how a scene begins, so its place in the tree is known by the whole row.
  const first: Map<string, INode> = new Map();
  return shots.map((shot): ICompiledScene | null => {
    if (!shot) return null;
    const row: readonly Pick<IBinding.IEarlier, "scene" | "staging">[] = [
      { scene: shot.scene, staging: shot.staging.selection },
      ...shot.before,
    ];
    return row.reduceRight<INode | null>((earlier, { scene, staging }, i) => {
      const known: Map<string, INode> = earlier ? earlier.later : first;
      const key: string = JSON.stringify(eachOwner(scene));
      let node: INode | undefined = known.get(key);
      if (!node) {
        node = {
          ...compileScene(request, staging, earlier, shot.before[i]?.at),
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
  request: Pick<IAutoMovieCompilerRequest, "staging">,
  staging: IAutoMovieCompilerSelection<"staging">,
  earlier: ICompiledScene | null,
  at: IBinding.IEarlier["at"] | undefined,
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
  return {
    staging,
    asked,
    result: request.staging.compile(asked),
    earlier,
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
