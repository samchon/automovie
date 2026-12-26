import type {
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IBorderPlace } from "./IBorderPlace";

/** Read a unit direction by its angle from the pole of a border and its azimuth around it. */
export function placeAtBorder(
  { pole, from }: IAutoMovieRigJointBall.IBorder,
  direction: IAutoMovieVector3,
): IBorderPlace {
  const dx: number = direction.x;
  const dy: number = direction.y;
  const dz: number = direction.z;
  const px: number = pole.x;
  const py: number = pole.y;
  const pz: number = pole.z;
  const fx: number = from.x;
  const fy: number = from.y;
  const fz: number = from.z;
  const along: number = dx * px + dy * py + dz * pz;
  const first: number = dx * fx + dy * fy + dz * fz;
  const second: number =
    dx * (py * fz - pz * fy) +
    dy * (pz * fx - px * fz) +
    dz * (px * fy - py * fx);
  const out: number = hypotBinary64(first, second);
  return {
    along,
    first,
    second,
    out,
    angle: atan2Binary64(out, along) * RAD2DEG,
    // The sign of a zero must not decide it.
    azimuth: out === 0 ? 0 : positiveModulo(atan2Binary64(second, first) * RAD2DEG, 360),
  };
}
