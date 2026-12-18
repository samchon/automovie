/** The name of a wall's boundary and element in the building. */
export function nameBuildingWall(level: string, wall: string): string {
  return `${level}/wall/${wall}`;
}
