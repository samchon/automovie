import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { readContactAt } from "./readContactAt";
import { readLinkFrame } from "./readLinkFrame";

/** Give a contact where its bearer has it at one second of a smooth part, with its forces there. */
export function placeContactAt(
  contact: AutoMovieKinematicsMassMovement.IContact,
  { start, end }: IAutoMovieMotionInterval,
  second: number,
  side: AutoMovieCompilerSide,
): AutoMovieKinematicsMassSupport.IContact {
  const at: AutoMovieKinematicsMassSupport.IContact = readContactAt(
    contact,
    { begin: start, end },
    second - start,
  );
  if (!contact.moves) return at;
  const { place, attitude } = contact.moves;
  const values: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  if (place)
    Cubic.readStagedCurve(place, second, side, values, undefined, 0);
  if (attitude)
    Cubic.readStagedCurve(attitude, second, side, values, undefined, 3);
  const { position, rotation: turned }: IAutoMovieRigidTransform = readLinkFrame(
    values,
    0,
  );
  const rotation = Q.normalize(turned);
  const move: (point: Vector) => Vector = Rigid.preparePoint({
    position,
    rotation,
  });
  return {
    ...at,
    corners: at.corners.map(move),
    habit: at.habit && at.habit.map(move),
    normal: at.normal && Q.rotateVector(rotation, at.normal),
  };
}
