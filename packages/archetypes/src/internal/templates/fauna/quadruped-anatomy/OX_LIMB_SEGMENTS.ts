import type { IOxLimbSegments } from "./IOxLimbSegments";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";

/**
 * Distances between the joints in metres. Hakim et al. 2019, Table 3, p. 52,
 * digital FH surface distances (https://journal.ipb.ac.id/index.php/ipthp/article/download/26574/17155/#page=6).
 * These lengths are explicit specimen inputs, with no transfer by withers
 * height and no claim of Kathani skeletal measurements. The digit is an
 * estimate, which no study measured.
 */
export const OX_LIMB_SEGMENTS: Readonly<Required<IOxLimbSegments>> = {
  fore: [0.3876, 0.3922, 0.2425],
  hind: [0.4745, 0.4497, 0.2855],
  neck: 0.3692,
  digit: { operator: "*", left: 0.1, right: OX_BODY_MEASURES.withers },
};
