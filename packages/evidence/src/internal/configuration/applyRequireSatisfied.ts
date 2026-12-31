import type {
  IEvidenceClaim,
  IEvidenceReference,
} from "@wrtnlabs/evidence";

/**
 * Enable `requireSatisfied: true` on every reference of the assembled claims
 * unless a reference explicitly sets `requireSatisfied`.
 */
export function applyRequireSatisfied(
  claims: readonly IEvidenceClaim[],
): IEvidenceClaim[] {
  return claims.map(
    (claim: IEvidenceClaim): IEvidenceClaim => ({
      ...claim,
      reference: Array.isArray(claim.reference)
        ? claim.reference.map(withRequireSatisfied)
        : withRequireSatisfied(claim.reference),
    }),
  );
}

/** Set `requireSatisfied: true` when the reference leaves it unspecified. */
function withRequireSatisfied(
  reference: IEvidenceReference,
): IEvidenceReference {
  return reference.requireSatisfied === undefined
    ? { ...reference, requireSatisfied: true }
    : reference;
}
