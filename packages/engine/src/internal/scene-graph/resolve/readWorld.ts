/**
 * Read a required world matrix by node ID from the supplied map.
 *
 * The returned matrix is borrowed. If absent, the error names the ID, role
 * and owner. The owner defaults to world driver.
 */
export function readWorld(
  world: Map<string, number[]>,
  id: string,
  role: string,
  owner: string = "world driver",
): number[] {
  const matrix: number[] | undefined = world.get(id);
  if (matrix === undefined)
    throw new Error(`${owner} ${role} node "${id}" was not provided`);
  return matrix;
}
