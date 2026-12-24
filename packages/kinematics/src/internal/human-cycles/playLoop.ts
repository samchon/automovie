import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanLoop,
  IAutoMovieMotionOccurrence,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { cueSecond } from "../human-interruption/cueSecond";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPerformanceTiming } from "../performance/IPerformanceTiming";

/**
 * Play the passes of a loop, each entered where the one before it ended.
 *
 * A counted loop plays its count. Another plays until a pass reaches the second
 * of the cut, which `cutAction` then takes out of that pass. The first pass
 * decides whether the root does what the loop's policy says, because every
 * further pass repeats it.
 */
export function playLoop<Output>(
  { loop, call, prior, rows, placed, cursor, entry, play }: playLoop.IProps<Output>,
): IAutoMovieResult<Output | null, Registry.IRelative<string>, null> {
  const { count, root } = loop;
  const { until, id } = call.action;
  /** The pass whose instant cuts the loop, where the cue names one of its own. */
  let named: number = 0;
  if (count === undefined) {
    if (!until) return motionFailure("motion.loop", "timing", id, "a count of passes, or a cut",
      "The loop has no count, and nothing cuts the action.", ["loop", "count"]);
    if (until.type === "share") return motionFailure("motion.loop", "timing", until.ratio, "a cut at a cue",
      "A loop without a count has no length to take a share of.", ["loop", "count"]);
    if (
      until.type === "instant" &&
      until.performer === call.performer &&
      until.anchor === id
    ) {
      const pass: "first" | "last" | number | undefined = until.iterations?.at(
        -1,
      );
      if (pass === undefined || pass === "last") return motionFailure("motion.loop", "timing", pass ?? null,
        "a cut in a pass named by its number", "A loop without a count has no last pass.", ["loop", "count"]);
      named = pass === "first" ? 0 : pass;
    }
  }
  const entered: Frame | undefined = entry();
  if (
    root.heading.origin === "origin" ||
    root.height.origin === "origin" ||
    root.ground.origin === "origin"
  ) {
    const spawn: Frame | undefined = call.entry?.();
    if (!entered || !spawn) return motionFailure("motion.loop", "reference", id, "a resolved entry placement",
      "Nothing says how far the performer stands from where they were placed.", ["loop", "root"]);
    const { axis, amount, unit } = departed(
      spawn,
      entered,
      ({ origin }) => origin === "origin",
      root,
    );
    if (axis) return motionFailure("motion.loop", "conflict", amount, "an entry at the performer's placed frame",
      `The first pass would start ${amount.toFixed(3)} ${unit} away from where the performer stands.`, ["loop", "root", axis, "origin"]);
  }
  for (let pass = 0;; ++pass) {
    const opened: number = cursor();
    const output: Output | null = play(pass);
    if (output === null) return { success: true, value: null };
    if (!(cursor() >
      opened)) return motionFailure("motion.loop", "timing", 0, "a pass of a positive length",
      "A pass that takes no time never reaches the end of the loop.", ["loop"]);
    if (pass === 0) {
      const left: Frame | undefined = entry();
      const { axis, amount, unit } = entered && left
        ? departed(entered, left, ({ motion }) => motion === "stripped", root)
        : { axis: null, amount: 0, unit: "m" };
      // The feet stand on the floor of the world, so taking the way out of the root alone would tear them off it.
      if (axis) return motionFailure("motion.loop", "conflict", amount, "a baked movement, or a pass that ends where it began",
        `A pass carries the body ${amount.toFixed(3)} ${unit} on its feet, and none of that can be taken out.`,
        ["loop", "root", axis, "motion"]);
    }
    if (
      count !== undefined ? pass + 1 >= count : pass >= named && ended(cursor())
    )
      return { success: true, value: output };
  }

  function ended(second: number): boolean {
    const cue: ReturnType<typeof cueSecond> = until && until.type !== "share" && until.type !== "proximity"
      ? cueSecond(call, until, rows, prior, placed)
      : null;
    return !cue || second >= cue.second;
  }
}

/** The first of the chosen axes on which one frame is away from another by more than film shows. */
function departed(
  from: Frame,
  to: Frame,
  chosen: (axis: IAutoMovieMotionHumanLoop["root"]["heading"]) => boolean,
  root: Context.IData<IAutoMovieMotionHumanLoop>["root"],
): { readonly axis: "heading" | "height" | "ground" | null; readonly amount: number; readonly unit: "m" | "degrees" } {
  const turn: number = Q.angle(from.rotation, to.rotation);
  const rise: number = Math.abs(to.position.y - from.position.y);
  const way: number = V.horizontalDistance(from.position, to.position);
  if (chosen(root.ground) && way > Film.FILM_REFINEMENT)
    return { axis: "ground", amount: way, unit: "m" };
  if (chosen(root.height) && rise > Film.FILM_REFINEMENT)
    return { axis: "height", amount: rise, unit: "m" };
  if (chosen(root.heading) && turn > Film.FILM_REFINEMENT_ANGLE)
    return { axis: "heading", amount: turn, unit: "degrees" };
  return { axis: null, amount: 0, unit: "m" };
}

export namespace playLoop {
  export interface IProps<Output> {
    readonly loop: Context.IData<IAutoMovieMotionHumanLoop>;
    readonly call: IPerformanceCall;
    readonly prior: Pick<IPerformanceTiming, "actions" | "cues" | "interactions" | "speech">;

    /** The rows and the actions of the passes, which `play` adds to. */
    readonly rows: readonly Reader.IAction[];
    readonly placed: ReadonlyMap<IAutoMovieMotionOccurrence, Pick<IHumanAction, "row" | "parts">>;

    /** The film second the passes have reached. */
    readonly cursor: () => number;

    /** Where the body stands there, undefined while no clock says. */
    readonly entry: () => Frame | undefined;

    /** Place one more pass; null once it is refused. */
    readonly play: (pass: number) => Output | null;
  }
}
