import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGaitBody } from "./IGaitBody";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import { assembleGait } from "./assembleGait";
import { nameFootfalls } from "./nameFootfalls";

/** One declared footfall with its instants in seconds. */
interface IFootfall {
  side: AutoMovieHumanSide;

  /** The second the foot leaves; the previous landing when absent. */
  leave?: number;

  land: number;

  /** The sole's frame after landing, or `null` where none is declared. */
  place: IAutoMovieRigidTransform | null;

  /** Metres from the place within which a planted foot stays instead. */
  stay?: number;

  /** The sole stays on the floor on its way, so both feet may move at once. */
  slide?: boolean;

  /** What the contact that it lands in takes over. */
  landing?: IGaitStep["landing"];
}

/**
 * Plan declared footfalls in their order.
 *
 * A step without a place restores the stance the body entered with: the foot
 * lands where it stood to the other one on entry. So a step in and the step
 * that follows it carry a guard along the floor unchanged.
 *
 * @param props.steps The footfalls in the order they are declared.
 * @param props.seconds The plan's length, at or after the last landing.
 * @returns The plan. A timing refusal at the first footfall that leaves before
 *   the previous one has landed, or lands no later than it leaves; it names the
 *   missing seconds.
 */
export function planFootwork(props: {
  entry: IGaitStance;
  body: IGaitBody;
  steps: readonly IFootfall[];
  seconds: number;
  on?: string;
}): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
  const { entry, body, steps, seconds, on } = props;
  const feet: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> = { ...entry.feet };
  const relations: Readonly<Record<AutoMovieHumanSide, IAutoMovieRigidTransform>> = {
    left: Rigid.prepareRelative(entry.feet.right)(entry.feet.left),
    right: Rigid.prepareRelative(entry.feet.left)(entry.feet.right),
  };
  const timed: IGaitStep[] = [];
  let last: number = 0;
  for (const [index, { side, land, place: declared, stay, slide, landing, leave = last }] of steps.entries()) {
    function late(value: number, missing: number, expected: string): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
      return motionFailure("motion.footwork", "timing", value, expected,
        "The other foot does not bear for " + missing + " seconds of this step.", ["props", "steps", index]);
    }
    if (leave < last && !slide) return late(leave, last - leave, "a foot that leaves after the previous landing");
    if (land <= leave) return late(land, leave - land, "a foot that lands after it leaves");
    if (land > seconds) return late(land, land - seconds, "a foot that lands within the action");
    last = Math.max(last, land);
    const other: IAutoMovieRigidTransform = feet[side === "left" ? "right" : "left"];
    const place: IAutoMovieRigidTransform = declared ?? Rigid.prepareCompose(other)(relations[side]);
    if (stay !== undefined && V.distance(feet[side].position, place.position) <= stay) continue;
    feet[side] = place;
    timed.push({ side, leave, land, place, ...(slide && { slide }), ...(landing && { landing }) });
  }
  return { success: true, value: assembleGait({
    entry, body, steps: timed, seconds, events: nameFootfalls(timed), ...(on !== undefined && { on }),
  }) };
}
