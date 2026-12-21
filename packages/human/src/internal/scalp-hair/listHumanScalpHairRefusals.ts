import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";

/**
 * List the authored scalp fields that no source gives a shape, in the
 * contract's field order: length, curl, hairline.
 *
 * Curl classes V to VIII need a curve below 1.2 cm, a curl index and a wave
 * count that no sourced groom has, and the `rectangular` and `triangular`
 * hairlines are described in words alone. A cut that does not fit its
 * generated head, such as one reaching the shoulders, is refused while it is
 * prepared. A shaved scalp emits no hair, so it admits every style, curl and
 * hairline. Colour never affects geometry and is not read.
 */
export function listHumanScalpHairRefusals(
  hair: Pick<IAutoMovieHumanScalpHair, "length" | "curl" | "hairline">,
): string[] {
  const length: number = hair.length;
  if (length === 0) return [];
  const findings: string[] = [];
  const validLength: boolean = length >= 0 && length <= 1500;
  if (!validLength)
    findings.push(`hair.length ${length} mm is outside the 0 to 1500 mm contract.`);
  if (HUMAN_HAIR_HELICES[hair.curl] === undefined)
    findings.push(`hair.curl ${hair.curl} has no sourced curve below 1.2 cm.`);
  if (!isHumanHairlineShaped(hair.hairline))
    findings.push(`hair.hairline ${hair.hairline} has no measured boundary.`);
  return findings;
}
