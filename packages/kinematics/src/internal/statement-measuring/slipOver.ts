import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import { meetRound } from "../surface-touch/meetRound";
import { slipAlong } from "../surface-touch/slipAlong";
import { standTouch } from "../surface-touch/standTouch";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import type { ISurfacesAsk } from "./ISurfacesAsk";
import { compareFrames } from "./compareFrames";
import { offsetMoved } from "./offsetMoved";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const RADIAN: number = Math.PI / 180;

/**
 * How far a surface has slipped over the one under it, along `x` and `z` of their relation,
 * with its change.
 *
 * The slip is known where the upper side stands as the reference says. From there it goes on
 * by what the frame has gone, `c`, and by what its turn `r` carries the touching point at the
 * arm `d`: `c + r x d`, along the plane that touches both there. For a surface of one radius
 * that rolls over a plane about one axis this holds for any turn below half a turn, and for
 * any other pair to the first order. So a reference near the pose that is asked is exact.
 * Without one the pose itself is it, and only the change says something.
 *
 * @reference [D. J. Montana, The Kinematics of Contact and Grasp, Int. J. Robot. Res. 7(3):17–32 (1988)](https://doi.org/10.1177/027836498800700302): first-order rolling contact slip `c + r x d` projected onto the contact tangent plane.
 */
export function slipOver(
  flat: IMovedFrame,
  round: IMovedFrame,
  { plane, over, touch, reference }: ISurfacesAsk.IRolls,
): IComparison {
  const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const { add, cross, scale, subtract } = AutoMovieGeometryVector3;
  const at: IAutoMovieRigidTransform = reference?.at ??
    AutoMovieGeometryRigidTransform.prepareRelative(flat.at)(round.at);
  const [sx, sz]: readonly [number, number] = reference?.slip ?? [0, 0];
  const { value, change, drifts }: IComparison = compareFrames(
    flat,
    offsetMoved(round, ORIGIN, inverse(at.rotation)),
    null,
  );
  const met: IRoundTouch = meetRound(
    touch && standTouch(touch, flat.at),
    over,
    at,
  );
  const along: ReturnType<typeof slipAlong> = slipAlong(
    met,
    over.rolls && rotateVector(at.rotation, over.rolls),
    plane === "b",
  );
  const slip = (
    of: (row: number) => number,
    from: IAutoMovieVector3,
  ): readonly [x: number, z: number] => {
    const [gone, turned]: readonly IAutoMovieVector3[] = [0, 3].map(
      (row: number): IAutoMovieVector3 => ({
        x: of(row),
        y: of(row + 1),
        z: of(row + 2),
      }),
    );
    return along(
      add(subtract(gone!, from), cross(scale(turned!, RADIAN), met.arm)),
    );
  };

  const [x, z] = slip((row: number): number => value[row]!, at.position);
  const columns: readonly (readonly [number, number])[] = Array.from(
    change[0]!,
    (_: number, column: number) =>
      slip((row: number): number => change[row]![column]!, ORIGIN),
  );
  return {
    value: Float64Array.of(x + sx, z + sz),
    change: [
      Float64Array.from(columns, ([one]) => one),
      Float64Array.from(columns, ([, one]) => one),
    ],
    drifts,
  };
}
