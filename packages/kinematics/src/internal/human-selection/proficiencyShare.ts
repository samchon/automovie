import { AutoMovieGeometryUnitStepOperations as Unit } from "@automovie/geometry";
import type { IAutoMovieProficiency } from "@automovie/interface";

/** Project an optional axis override onto the declared novice-to-elite range. */
export function proficiencyShare(
  profile: IAutoMovieProficiency,
  axis?: IAutoMovieProficiency.Axis,
): number {
  const x = (axis && profile.axes?.[axis]) ?? (profile.type === "level"
    ? { novice: 0, amateur: 1 / 3, trained: 2 / 3, elite: 1 }[profile.level] : profile.p);
  return x >= 0 && x <= 1 ? Unit.smoothstep(x) : NaN;
}
