/** Invert the numbering of roots and coordinates. The last offset counts all unknowns. */
export function numberOwners(roots: Int32Array): Int32Array {
  const owners = new Int32Array(roots[roots.length - 1]!);
  for (let body: number = 0; body + 1 < roots.length; ++body)
    owners.fill(body, roots[body]!, roots[body + 1]!);
  return owners;
}
