import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyTerms } from "../body-solve/IBodyTerms";
import { motionFailure } from "../motion/motionFailure";
import type { IArmTrack } from "./IArmTrack";
import type { ICustodyAction } from "./ICustodyAction";
import { gripFrame } from "./gripFrame";
import { prepareRigidPath } from "./prepareRigidPath";

/**
 * Bring an entered hand to a grip. The way there is only passed near, the grip itself is met.
 *
 * @param terms The terms on which the hand meets the grip.
 */
export function prepareApproach(
  context: ICustodyAction,
  side: AutoMovieHumanSide,
  start: number,
  close: number,
  target: Frame,
  closure?: Reader.ISubject,
  bend?: IArmTrack["bend"],
  terms?: IBodyTerms,
):IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  const { row, base, rigs, arms } = context;
  const { performer, action } = row;
  const owner = base(performer, { filmSecond: start });
  const entered = owner && gripFrame(rigs, owner, side);
  if (!owner || !entered) return motionFailure("motion.custody", "reference", side,
    "a measured grip on the entered hand", "The hand has no posed grip frame.");
  const read = prepareRigidPath([{ time: start, pose: entered }, { time: close, pose: target }]);
  if (!read) return motionFailure("motion.custody", "timing", action,
    "positive approach time", "The hand cannot travel to the grip at one instant.");
  arms.push({ performer, action, side, start, end: close, bend, kept: [{ start: close, end: close }],
    pickup: closure && { opening: owner, closure },
    terms: terms && (({ filmSecond }) => filmSecond < close ? null : terms),
    at: (instant) => read(instant.filmSecond) });
  return { success: true, value: Rigid.prepareRelative(owner.root)(entered) };
}
