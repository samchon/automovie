import type {
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scale } from "../../vectors/vector3/scale";
import type { IJointBasisHandedness } from "./IJointBasisHandedness";

/** Read a basis's handedness and signed twist axis by one triple product. */
export function readJointBasisHandedness(
  basis: IAutoMovieJointAxes,
): IJointBasisHandedness {
  // Right-handedness of the basis: +1 when flex × abd = +twist. A left-handed
  // triple is made right-handed by extracting against −twist, then negating the
  // recovered twist (a rotation about −t by θ is one about t by −θ).
  // The triple product t · (f × a), read in the cross product's and the dot's
  // own order, so the sign is the one those owners give.
  const f: IAutoMovieVector3 = basis.flexion;
  const a: IAutoMovieVector3 = basis.abduction;
  const t: IAutoMovieVector3 = basis.twist;
  const triple: number =
    t.x * (f.y * a.z - f.z * a.y) +
    t.y * (f.z * a.x - f.x * a.z) +
    t.z * (f.x * a.y - f.y * a.x);
  // A right-handed basis, the common case, extracts against its own twist
  // axis (scaling by 1 changes no component), so only a left-handed one
  // forms a vector.
  return triple >= 0
    ? { handed: 1, twistAxis: t }
    : { handed: -1, twistAxis: scale(t, -1) };
}
