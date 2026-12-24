import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IArmTrack } from "./IArmTrack";
import type { ICustodyAction } from "./ICustodyAction";
import { gripFrame } from "./gripFrame";
import { prepareRigidPath } from "./prepareRigidPath";

export function prepareApproach(
  context: ICustodyAction,
  side: AutoMovieHumanSide,
  start: number,
  close: number,
  target: Frame,
  closure?: Reader.ISubject,
  fitted?: IAutoMoviePose,
  bend?: IArmTrack["bend"],
  clearProp?: NonNullable<IArmTrack["pickup"]>["clearProp"],
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  const { row, base, rigs, arms } = context;
  const { performer, action } = row;
  const owner = base(performer, { filmSecond: start });
  const entered = owner && gripFrame(rigs, owner, side);
  if (!owner || !entered) return motionFailure("motion.custody", "reference", side,
    "a measured grip on the entered hand", "The hand has no posed grip frame.");
  const read = prepareRigidPath([
    { time: start, pose: entered },
    { time: close, pose: target },
  ]);
  if (!read) return motionFailure("motion.custody", "timing", action,
    "positive approach time", "The hand cannot travel to the grip at one instant.");
  arms.push({
    performer,
    action,
    side,
    start,
    end: close,
    bend,
    pickup: closure && { opening: owner, closure, fitted, ...(clearProp ? { clearProp } : {}) },
    at: (instant) => read(instant.filmSecond),
  });
  return { success: true, value: Rigid.prepareRelative(owner.root)(entered) };
}
