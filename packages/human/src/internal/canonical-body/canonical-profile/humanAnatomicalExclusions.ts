import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

/**
 * Pairs whose solids overlap by anatomy beside a joint, though the joint links
 * neither to the other. Every body with both carriers has them.
 */
export function humanAnatomicalExclusions(
  carriers: ReadonlySet<string>,
): IAutoMoviePhysicalProfile.ICollisionExclusion[] {
  return (["left", "right"] as const).flatMap((side) => [
    // The shoulder lies inside the chest's girth, so a hanging upper arm's root
    // crosses the ring the chest shares with the abdomen below it, whatever the
    // abduction short of a raised arm.
    {
      a: "spine", b: `${side}UpperArm`,
      reason: "the upper arm's root crosses the trunk ring the chest shares with the abdomen at the shoulder",
    },
    // The thumb's carpometacarpal joint sits on the trapezium at the wrist, so
    // the metacarpal's base meets the forearm's distal end across the wrist's
    // flexion, as when a hand opens flat on a bent wrist.
    {
      a: `${side}LowerArm`, b: `${side}ThumbMetacarpal`,
      reason: "the thumb's carpometacarpal joint sits at the wrist, so the metacarpal's base meets the forearm's distal end across the wrist's range",
    },
  ]).filter(({ a, b }) => carriers.has(a) && carriers.has(b));
}
