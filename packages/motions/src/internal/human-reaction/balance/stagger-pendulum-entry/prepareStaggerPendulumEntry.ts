import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  prepareHumanBalanceCentre,
} from "../../../balance-reading/prepareHumanBalanceCentre";
import { prepareHumanFootSole } from "../../../../posture/internal/prepareHumanFootSole";
import { prepareHumanFramePoint } from "../../../../posture/internal/prepareHumanFramePoint";
import { readStrikingEntryFeet } from "../../../striking-target/readStrikingEntryFeet";
import { readStaggerPendulumFrequency } from "../stagger-bounds/readStaggerPendulumFrequency";
import { prepareStaggerBend } from "../stagger-knots/prepareStaggerBend";
import type { IStaggerPendulumEntry } from "./IStaggerPendulumEntry";

/**
 * The entry's geometry a pendulum starts from, which depends on the body and
 * the entry alone: the frequency, the whole-body centre of mass (one full
 * forward-kinematics read), the root, the heading's axes, the feet, the
 * soles' narrowest side-by-side width and length, and the trunk's shift of
 * the centre of mass per sine of its tilt (`staggerKnots.bending`, three more
 * centre-of-mass reads).
 * Parameter body: The body.
 * Parameter entry: The posture the push meets.
 * Returns: The fixed geometry, shared by every pendulum of one search over
 * speeds and foot orders.
 */
export function prepareStaggerPendulumEntry(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMovieMotionHumanActionContext["entry"],
): IStaggerPendulumEntry {
  const forward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.posture.yaw,
  })({ x: 0, y: 0, z: 1 });
  const across: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  const entered: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = readStrikingEntryFeet(entry);
  const soles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootSole>
  > = {
    left: prepareHumanFootSole(body, "left"),
    right: prepareHumanFootSole(body, "right"),
  };
  const w: number = readStaggerPendulumFrequency(body);
  const centreOf: ReturnType<typeof prepareHumanBalanceCentre> =
    prepareHumanBalanceCentre(body);
  const centre: IAutoMovieVector3 = centreOf(entry.posture);
  const outlines: IStaggerPendulumEntry["outlines"] = {
    left: soles.left(entered.left),
    right: soles.right(entered.right),
  };
  return {
    w,
    centre,
    root: entry.posture.root,
    forward,
    across,
    entered,
    width: extent(outlines, entered, across),
    length: extent(outlines, entered, forward),
    bend: prepareStaggerBend(body, entry, centreOf),
    soles,
    outlines,
  };
}

/*
 * Each entry sole's ankle-relative extent along an axis, the larger of the
 * two.
 */
function extent(
  outlines: IStaggerPendulumEntry["outlines"],
  entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  axis: IAutoMovieVector3,
): number {
  return Math.max(
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): number => {
        const along: number[] = outlines[side].map(
          (q: IAutoMovieVector3): number =>
            AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(q, entered[side].ankle), axis),
        );
        return Math.max(...along) - Math.min(...along);
      },
    ),
  );
}
