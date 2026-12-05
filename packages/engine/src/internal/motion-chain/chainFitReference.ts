import type { ILimbOptions } from "./prepare-chain-fit/ILimbOptions";
import type { IReference } from "./prepare-chain-fit/IReference";

/**
 * The reference a limb's options give: the chain's two records, read both as
 * the rig's reference rotations and as the articulation whose mid frame the fit
 * reads, with weight 1 when omitted; none without a reference.
 *
 * @param reference The options' reference.
 * @returns The fit's reference.
 */
export function chainFitReference(
  reference: ILimbOptions["reference"],
): IReference {
  return reference === undefined
    ? { upper: undefined, lower: undefined, weight: 1, joints: undefined }
    : {
        upper: reference.upper,
        lower: reference.lower,
        weight: reference.weight ?? 1,
        joints: { upper: reference.upper, lower: reference.lower },
      };
}
