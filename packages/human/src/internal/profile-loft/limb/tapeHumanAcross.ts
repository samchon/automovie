import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { tapeHumanPlane } from "./tapeHumanPlane";

/**
 * Tape round a tube, square to the bone at a place, in millimetres.
 *
 * Next to a bent joint the sections of a tube still lean, so none of them is the one that a tape
 * finds.
 *
 * @param joints Joints of the limb. The bone of the place runs from one of them to the next, and the last one goes on.
 */
export function tapeHumanAcross(
  tube: Pick<IHumanLimbTube, "at">,
  joints: readonly AutoMovieVector3Tuple[],
  place: number,
  missing?: (turn: number) => void,
): number | null {
  const bone: number = Math.min(joints.length - 2, Math.floor(place));
  const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints[bone + 1]!, joints[bone]!);
  return tapeHumanPlane(
    tube,
    {
      point: AutoMovieGeometrySolidVector.add(joints[bone]!, AutoMovieGeometrySolidVector.scale(way, place - bone)),
      normal: AutoMovieGeometrySolidVector.unit(way)!,
    },
    place,
    STEP,
    missing,
  );
}

/** Way between two sections in bones. */
const STEP: number = 0.02;
