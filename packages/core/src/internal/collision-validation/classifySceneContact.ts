import type { IAutoMovieSceneCollision } from "@automovie/interface";

/** Grade a measured depth only when its precision interval clears the limit. */
export function classifySceneContact(
  basis: "displayed" | "proxy",
  penetration: number,
  margin: number,
  allowance: number | null,
): IAutoMovieSceneCollision.IFinding["status"] {
  if (basis === "proxy") return penetration > margin ? "proxy" : "candidate";
  if (penetration - margin > (allowance ?? 0)) return "confirmed";
  if (
    allowance !== null &&
    penetration > margin &&
    penetration + margin <= allowance
  )
    return "permitted";
  return "candidate";
}
