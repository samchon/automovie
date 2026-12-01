import {
  type IAutoMovieSoftBodyHeldLoads,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSoftBodyNeighbours } from "../AutoMovieEngineSoftBodyNeighbours";
import { softBodyDihedralGradient } from "./softBodyDihedralGradient";
import { softBodyNeighbourOf } from "./softBodyNeighbourOf";

/*
 * The force each held particle (an anchor, of zero inverse mass) bears from the
 * compliant constraints that tie it to the rest of the lattice, at the end of a
 * step: the pull a hand holding a cord's end feels.
 *
 * In XPBD a constraint's force is its gradient times its multiplier over the
 * step squared (Macklin, Müller and Chentanez 2016, MIG 2016, equation 9's
 * relation f = grad C^T lambda / dt^2). For an edge from particle i to k with
 * unit direction n from k to i, the force on k is -lambda n / dt^2; a stretched
 * edge has a negative multiplier, so the force points from the held particle
 * into the body that hangs from it. A tether is the same relation with its
 * held root as k. A dihedral bend's force on each of its held particles is
 * lambda grad / dt^2 with that particle's angle gradient. Every direction and
 * gradient is read at the step's final positions, where the last sweep left
 * the constraint. Edges come first, then tethers by particle, then bends in
 * their listed order, so the sums are added in one fixed order.
 * Parameter props: The lattice, the step's positions, the inverse masses, the rest
 * lengths, the multipliers, the step, and the tethers and bends when declared.
 * Returns: The force on every held particle that a constraint pulls, newtons,
 * world frame, by particle.
 */
export function softBodyHeldLoads(
  props: IAutoMovieSoftBodyHeldLoads.IProps,
): ReadonlyMap<number, IAutoMovieVector3> {
  const { columns, rows, position, inverseMass }: typeof props = props;
  const scale: number = 1 / (props.dt * props.dt);
  const out: Map<number, IAutoMovieVector3> = new Map();
  function add(particle: number, x: number, y: number, z: number): void {
    const was: IAutoMovieVector3 = out.get(particle) ?? { x: 0, y: 0, z: 0 };
    out.set(particle, { x: was.x + x, y: was.y + y, z: was.z + z });
  }
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const particle: number = row * columns + column;
      for (let at: number = 0; at < AutoMovieEngineSoftBodyNeighbours.length; ++at) {
        if (props.restLength[particle * AutoMovieEngineSoftBodyNeighbours.length + at] < 0) continue;
        const other: number = softBodyNeighbourOf(
          columns,
          rows,
          column,
          row,
          at,
        );
        if (other < particle) continue;
        const heldI: boolean = inverseMass[particle] === 0;
        const heldK: boolean = inverseMass[other] === 0;
        if (heldI === heldK) continue;
        const dx: number = position[particle * 3] - position[other * 3];
        const dy: number = position[particle * 3 + 1] - position[other * 3 + 1];
        const dz: number = position[particle * 3 + 2] - position[other * 3 + 2];
        const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (length === 0) continue;
        const f: number =
          (props.lambda[particle * AutoMovieEngineSoftBodyNeighbours.length + at] * scale) / length;

        // On i the force is +lambda n / dt^2, on k it is -lambda n / dt^2.
        if (heldI) add(particle, f * dx, f * dy, f * dz);
        else add(other, -f * dx, -f * dy, -f * dz);
      }
    }

  const tethers: IAutoMovieSoftBodyHeldLoads.ITethers | null =
    props.tethers ?? null;
  if (tethers !== null)
    for (let particle: number = 0; particle < tethers.root.length; ++particle) {
      const root: number = tethers.root[particle];
      // A particle a boundary held after the tethers were built bears no
      // tether, and an untouched tether has no multiplier.
      if (
        root < 0 ||
        inverseMass[particle] === 0 ||
        tethers.lambda[particle] === 0
      )
        continue;
      const dx: number = position[particle * 3] - position[root * 3];
      const dy: number = position[particle * 3 + 1] - position[root * 3 + 1];
      const dz: number = position[particle * 3 + 2] - position[root * 3 + 2];
      const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (length === 0) continue;
      const f: number = (-tethers.lambda[particle] * scale) / length;
      add(root, f * dx, f * dy, f * dz);
    }

  const bends: IAutoMovieSoftBodyHeldLoads.IBends | null = props.bends ?? null;
  if (bends !== null) {
    const gradient: Float64Array<ArrayBuffer> = new Float64Array(12);
    for (let at: number = 0; at < bends.lambda.length; ++at) {
      const vertices: readonly number[] = [
        bends.vertices[at * 4],
        bends.vertices[at * 4 + 1],
        bends.vertices[at * 4 + 2],
        bends.vertices[at * 4 + 3],
      ];
      // As for an edge, a bend wholly free or wholly held ties no held
      // particle to the cloth.
      const held: number = vertices.filter(
        (vertex: number): boolean => inverseMass[vertex] === 0,
      ).length;
      if (bends.lambda[at] === 0 || held === 0 || held === 4) continue;
      if (
        !softBodyDihedralGradient(
          position,
          vertices[0]!,
          vertices[1]!,
          vertices[2]!,
          vertices[3]!,
          gradient,
        )
      )
        continue;
      const f: number = bends.lambda[at] * scale;
      vertices.forEach((vertex: number, k: number): void => {
        if (inverseMass[vertex] === 0)
          add(
            vertex,
            f * gradient[k * 3],
            f * gradient[k * 3 + 1],
            f * gradient[k * 3 + 2],
          );
      });
    }
  }
  return out;
}
