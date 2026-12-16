import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

/**
 * List the authored scalp fields that straight cards cannot produce, in the
 * contract's field order: style, length, curl, hairline.
 *
 * Straight cards emerge along the local tangent plane and stay planar. They
 * reproduce the even crop and the tapered short cut up to 18 mm, the pilot's
 * measured coverage. A longer fibre leaves the curved scalp, so a bob or any
 * cut beyond 18 mm needs guides that bend over the head and hang. A curl
 * class beyond I needs curved guides, and a hairline other than `round` has
 * no authored boundary yet. A shaved scalp emits no hair, so it admits every
 * style, curl and hairline. Colour never affects geometry and is not read.
 */
export function listHumanScalpHairRefusals(
  hair: Pick<IAutoMovieHumanScalpHair, "style" | "length" | "curl" | "hairline">,
): string[] {
  const length: number = hair.length;
  if (length === 0) return [];
  const findings: string[] = [];
  if (hair.style === "bob")
    findings.push("hair.style bob hangs to a level cut and needs draped guides.");
  if (!(length >= 0 && length <= 1500))
    findings.push(`hair.length ${length} mm is outside the 0 to 1500 mm contract.`);
  else if (length > 18)
    findings.push(`hair.length ${length} mm exceeds the 18 mm straight-card limit.`);
  if (hair.curl !== "I")
    findings.push(`hair.curl ${hair.curl} needs curved guides.`);
  if (hair.hairline !== "round")
    findings.push(`hair.hairline ${hair.hairline} has no authored boundary.`);
  return findings;
}
