import { classifyOwner } from "./classifyOwner";

/** Only use direct binding if the entire surface has anatomical correspondence. */
export function canWeighAuthoredOwners(owners: readonly string[]): boolean {
  return owners.length !== 0 && owners.every((owner): boolean => classifyOwner(owner) !== null);
}
