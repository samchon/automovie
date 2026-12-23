import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import { listHumanHairDesignRefusals } from "../hair-style/listHumanHairDesignRefusals";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";

/**
 * List the authored scalp fields that cannot be grown: length, hairline, and
 * the fields of a style given as data.
 *
 * The `rectangular` and `triangular` hairlines are described in words alone. A
 * cut that does not fit its generated head, such as one reaching the shoulders,
 * is refused while it is prepared. A shaved scalp emits no hair, so it admits
 * every style, curl and hairline. Colour never affects geometry and is not read.
 */
export function listHumanScalpHairRefusals(
  hair: Pick<IAutoMovieHumanScalpHair, "style" | "length" | "hairline">,
): string[] {
  const length: number = hair.length;
  if (length === 0) return [];
  const findings: string[] = [];
  const validLength: boolean = length >= 0 && length <= 1500;
  if (!validLength)
    findings.push(`hair.length ${length} mm is outside the 0 to 1500 mm contract.`);
  if (!isHumanHairlineShaped(hair.hairline))
    findings.push(`hair.hairline ${hair.hairline} has no measured boundary.`);
  if (typeof hair.style === "object") findings.push(...listHumanHairDesignRefusals(hair.style));
  return findings;
}
