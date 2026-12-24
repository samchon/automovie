import type {
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IBorderPlace } from "./IBorderPlace";

/** Read a unit direction by its angle from the pole of a border and its azimuth around it. */
export function placeAtBorder(
  { pole, from }: IAutoMovieRigJointBall.IBorder,
  direction: IAutoMovieVector3,
): IBorderPlace {
  const [along, first, second]: readonly [number, number, number] = [
    V.dot(direction, pole),
    V.dot(direction, from),
    V.dot(direction, V.cross(pole, from)),
  ];
  const out: number = hypotBinary64(first, second);
  return {
    along, first, second, out,
    angle: atan2Binary64(out, along) * RAD2DEG,
    // The sign of a zero must not decide it.
    azimuth: out === 0 ? 0 : positiveModulo(atan2Binary64(second, first) * RAD2DEG, 360),
  };
}
