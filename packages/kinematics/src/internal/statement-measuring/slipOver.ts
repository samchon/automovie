import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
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
  const { x: armX, y: armY, z: armZ } = met.arm;
  const slipVec = (
    gx: number,
    gy: number,
    gz: number,
    tx: number,
    ty: number,
    tz: number,
  ): readonly [x: number, z: number] => {
    const rx: number = tx * RADIAN;
    const ry: number = ty * RADIAN;
    const rz: number = tz * RADIAN;
    return along({
      x: gx + (ry * armZ - rz * armY),
      y: gy + (rz * armX - rx * armZ),
      z: gz + (rx * armY - ry * armX),
    });
  };

  const [x, z] = slipVec(
    value[0]! - at.position.x,
    value[1]! - at.position.y,
    value[2]! - at.position.z,
    value[3]!,
    value[4]!,
    value[5]!,
  );
  const c0: Float64Array = change[0]!;
  const c1: Float64Array = change[1]!;
  const c2: Float64Array = change[2]!;
  const c3: Float64Array = change[3]!;
  const c4: Float64Array = change[4]!;
  const c5: Float64Array = change[5]!;
  const count: number = c0.length;
  const outX: Float64Array = new Float64Array(count);
  const outZ: Float64Array = new Float64Array(count);
  for (let column: number = 0; column < count; ++column) {
    const gx: number = c0[column]!;
    const gy: number = c1[column]!;
    const gz: number = c2[column]!;
    const tx: number = c3[column]!;
    const ty: number = c4[column]!;
    const tz: number = c5[column]!;
    if (gx === 0 && gy === 0 && gz === 0 && tx === 0 && ty === 0 && tz === 0)
      continue;
    const [dx, dz] = slipVec(gx, gy, gz, tx, ty, tz);
    outX[column] = dx;
    outZ[column] = dz;
  }
  return {
    value: Float64Array.of(x + sx, z + sz),
    change: [outX, outZ],
    drifts,
  };
}
