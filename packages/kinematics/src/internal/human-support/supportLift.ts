import type { IAutoMovieMotionHumanBase as Base } from "@automovie/interface";

/** Both exercise key spellings measure lift as a share of standing stature. */
export function supportLift({ posture }: Base.ISupportKey<string>): number {
  if (posture === "entered") return 0;
  if ("joints" in posture) return "lift" in posture ? (posture.lift ?? 0) : 0;
  return posture.trunk?.lift ?? 0;
}
