/*
 * The semantic id of the building space a binding hangs its drawable in.
 */
export function spaceOwner(
  environment: string | undefined,
  space: string | undefined,
): string | null {
  return environment === undefined || space === undefined
    ? null
    : `space:${environment}/${space}`;
}
