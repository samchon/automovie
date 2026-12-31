import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { bodyOfSolid } from "./bodyOfSolid";

/** Index the packed links once per set of solids, even when bodies are out of order. */
export function prepareSolidOwners(
  { first, bodies }: AutoMovieKinematicsStatementMeasuring.ISolids,
) {
  const owners = new Int32Array(bodies.links.length).fill(-1);
  const placed: number[] = [];
  for (let body = 0; body < first.length; ++body) {
    const start = first[body]!;
    if (start < 0) continue;
    placed.push(body);
    if (start < owners.length && owners[start] === -1) owners[start] = body;
  }
  let owner = -1;
  for (let i = 0; i < owners.length; ++i) {
    if (owners[i] !== -1) owner = owners[i]!;
    else owners[i] = owner;
  }
  // Preserve the original diagnostic for an out-of-range link.
  const find = (solid: number): number => owners[solid] ?? bodyOfSolid(first, solid);
  return Object.assign(find, { placed });
}
