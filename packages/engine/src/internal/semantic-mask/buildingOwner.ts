export function buildingOwner(
  scope: string,
  building: string | undefined,
): string | null {
  return building === undefined ? null : `building:${scope}/${building}`;
}
