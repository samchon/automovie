

/**
 * Order authored space identifiers lexically for deterministic adjacency
 * assertions.
 */
export function builtConnectorOperationTestAlphabetical(
  left: string,
  right: string,
): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
