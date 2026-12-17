import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Stand every flat piece at its declared place and join each sewn vertex at
 * the mean of its copies.
 *
 * GarmentCode d449629979 (MIT), `pygarment/meshgen/boxmeshgen.py`,
 * `rot_trans_vertex` and `_stitch_vertices`, whose pairwise means weigh the
 * copies of a corner unequally.
 *
 * @returns World `XYZ` triples per physical particle.
 */
export function placeGarment(
  topology: IAutoMovieGarmentTopology,
  placements: IAutoMovieGarmentCut["placements"],
  at: IAutoMovieVector3,
): Float64Array {
  const positions: Float64Array = new Float64Array(3 * topology.masses.length);
  const copies: Uint32Array = new Uint32Array(topology.masses.length);
  for (const [i, { x, y }] of topology.flat.entries()) {
    const { pivot, translation, turn } = placements[topology.panels[i]!]!;
    const yaw: number = turn.y * Math.PI / 180;
    const roll: number = turn.z * Math.PI / 180;
    const across: number = (x - pivot.x) * Math.cos(yaw);
    const up: number = y - pivot.y;
    const particle: number = topology.particles[i]!;
    ++copies[particle]!;
    positions[3 * particle]! +=
      at.x + translation.x + across * Math.cos(roll) - up * Math.sin(roll);
    positions[3 * particle + 1]! +=
      at.y + translation.y + across * Math.sin(roll) + up * Math.cos(roll);
    positions[3 * particle + 2]! +=
      at.z + translation.z - (x - pivot.x) * Math.sin(yaw);
  }
  for (let i: number = 0; i < positions.length; ++i)
    positions[i]! /= copies[Math.floor(i / 3)]!;
  return positions;
}
