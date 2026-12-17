import {
  AutoMovieCoreFilmTolerance as tolerance,
  AutoMovieCoreVector3 as v,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentDressing as Dressing } from "../../../garment/AutoMovieMotionGarmentDressing";
import { measureHumanThreadOpening } from "../../apparel/overhead/measureHumanThreadOpening";
import { dressingFailure } from "./dressingFailure";

/** The centred inscribed disk supplies a conservative off-centre clearance. */
export function checkGarmentPassage(
  passage: Dressing.IPassage,
  rim: readonly number[],
  positions: ArrayLike<number>,
  time: number,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
  const measured: ReturnType<typeof measureHumanThreadOpening> = measureHumanThreadOpening(
    rim.map(
      (id: number): Vector => ({
        x: positions[3 * id]!,
        y: positions[3 * id + 1]!,
        z: positions[3 * id + 2]!,
      }),
    ),
  );
  if (!measured.success)
    return dressingFailure("opening", passage.opening, measured.errors[0]!.reason, time);
  const point: Vector | undefined = passage.centre(time);
  if (!point)
    return dressingFailure("limb", passage.limb, "Missing displayed extremity.", time);
  const { normal, centre, clearance } = measured.value;
  const offset: Vector = v.subtract(point, centre);
  const axial: number = v.dot(normal, offset);
  const radial: number = v.length(v.addScaled(offset, normal, -axial));
  const directed: number = passage.direction === "enter" ? axial : -axial;
  const { radius, start, end }: Dressing.IPassage = passage;
  // An outward-wound sleeve's boundary has its Newell normal pointing
  // into the sleeve. The entering extremity exits through that boundary.
  if (
    !(Number.isFinite(directed) &&
      Number.isFinite(radial) &&
      (time !== start || directed >= radius) &&
      (time !== end || directed <= -radius) &&
      (time !== passage.time || Math.abs(directed) <= tolerance.REFINEMENT) &&
      (time === passage.time || (time < passage.time ? directed >= 0 : directed <= 0)))
  )
    return dressingFailure(
      "limb",
      { limb: passage.limb, directed },
      "The extremity did not cross the oriented cuff in order.",
      time,
    );
  if (Math.abs(directed) <= radius && !(radial + radius <= clearance))
    return dressingFailure(
      "opening",
      { opening: passage.opening, radial, radius, clearance },
      "The displayed extremity does not fit the moving cuff.",
      time,
    );
  return undefined;
}
