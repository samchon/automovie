import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import { listHumanHairDesignRefusals } from "../hair-style/listHumanHairDesignRefusals";
import { isHumanHairParted } from "./isHumanHairParted";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";

/**
 * List the authored scalp fields that cannot be grown: length, hairline,
 * density, lift, recession, and the fields of a style given as data.
 *
 * The `rectangular` and `triangular` hairlines are described in words alone. A
 * cut that does not fit its generated head, such as one reaching the shoulders,
 * is refused while it is prepared. A shaved scalp emits no hair, so it admits
 * every style, curl and hairline. Colour never affects geometry and is not read.
 */
export function listHumanScalpHairRefusals(
  hair: Pick<IAutoMovieHumanScalpHair, "style" | "length" | "curl" | "hairline" | "density" | "lift" | "recession">,
): string[] {
  const length: number = hair.length;
  if (length === 0) return [];
  const findings: string[] = [];
  const validLength: boolean = length >= 0 && length <= 1500;
  if (!validLength)
    findings.push(`hair.length ${length} mm is outside the 0 to 1500 mm contract.`);
  if (!isHumanHairlineShaped(hair.hairline))
    findings.push(`hair.hairline ${hair.hairline} has no measured boundary.`);
  const { density, lift, recession }: typeof hair = hair;
  if (density !== undefined && !(density >= 10 && density <= 400))
    findings.push(`hair.density ${density} per square centimetre is outside 10 to 400.`);
  if (lift !== undefined) {
    if (!(lift >= 0 && lift <= 40)) findings.push(`hair.lift ${lift} mm is outside 0 to 40 mm.`);
    if (validLength && !isHumanHairParted(hair))
      findings.push("hair.lift needs hair that falls from a part, a bob or a crop past 47 mm.");
  }
  if (recession !== undefined && !(recession >= -20 && recession <= 60))
    findings.push(`hair.recession ${recession} mm is outside -20 to 60 mm.`);
  if (typeof hair.style === "object") findings.push(...listHumanHairDesignRefusals(hair.style));
  return findings;
}
