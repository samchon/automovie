import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import { AutoMovieEngineSoftMaxParticles } from "../../soft/AutoMovieEngineSoftMaxParticles";
import type { ISoftClothEdge } from "./ISoftClothEdge";
import type { IIndexedSoftClothTopology } from "./IIndexedSoftClothTopology";

/** Stretch along triangle edges and bend where two oriented faces meet. */
export function prepareIndexedSoftCloth(
  domain: IAutoMovieIndexedSoftCloth,
): IIndexedSoftClothTopology {
  const triangles: IIndexedSoftClothTopology["triangles"] = [];
  const edges: ISoftClothEdge[] = [];
  const bends: number[] = [];
  const shortest = inspectIndexedSoftCloth(domain, { triangles, edges, bends });
  return { triangles, edges, bends: Int32Array.from(bends), shortest };
}

/** Validate the indexed rest mesh and read its shortest edge without solver arrays. */
export function shortestIndexedSoftClothRest(domain: IAutoMovieIndexedSoftCloth): number {
  return inspectIndexedSoftCloth(domain);
}

function inspectIndexedSoftCloth(
  { id, rest, mass, indices, solver }: IAutoMovieIndexedSoftCloth,
  collected?: Pick<IIndexedSoftClothTopology, "triangles" | "edges"> & { bends: number[] },
): number {
  const count: number = mass.length;
  if (
    count < 3 ||
    count > AutoMovieEngineSoftMaxParticles ||
    rest.length !== 3 * count ||
    indices.length < 3 ||
    indices.length % 3 !== 0 ||
    indices.length > 6 * AutoMovieEngineSoftMaxParticles
  )
    throw new RangeError(`soft body "${id}" has an invalid indexed cloth size`);

  // PositionBasedDynamics aa62c44f, Simulation/SimulationModel.cpp,
  // addClothConstraints and addBendingConstraints (MIT). A triangle model
  // contributes one stretch constraint per edge and a bend per interior edge.
  const incidence: Map<number, IIncidentEdge> = new Map();
  const used: Uint8Array<ArrayBuffer> = new Uint8Array(count);
  let shortest: number = Infinity;

  function side(a: number, b: number, opposite: number): void {
    const first: number = Math.min(a, b);
    const other: number = Math.max(a, b);
    const key: number = first * count + other;
    const prior: IIncidentEdge | undefined = incidence.get(key);
    if (prior !== undefined) {
      if (
        prior.shared || prior.forward === (a === first) || prior.opposite === opposite
      )
        throw new RangeError(
          `soft body "${id}" has an invalid shared edge ${first}–${other}`,
        );
      prior.shared = true;
      if (solver.dihedralCompliance !== undefined)
        collected?.bends.push(
          first,
          other,
          prior.forward ? prior.opposite : opposite,
          prior.forward ? opposite : prior.opposite,
        );
      return;
    }
    const x: number = rest[a * 3]! - rest[b * 3]!;
    const y: number = rest[a * 3 + 1]! - rest[b * 3 + 1]!;
    const z: number = rest[a * 3 + 2]! - rest[b * 3 + 2]!;
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (!(length > 0 && length < Infinity))
      throw new RangeError(
        `soft body "${id}" has a degenerate rest edge ${first}–${other}`,
      );
    shortest = Math.min(shortest, length);
    const incident = { forward: a === first, opposite, shared: false };
    if (collected === undefined) incidence.set(key, incident);
    else {
      const edge = { vertices: [first, other] as [number, number], length, ...incident };
      incidence.set(key, edge);
      collected.edges.push(edge);
    }
  }

  function valid(index: number): boolean {
    return Number.isInteger(index) && index >= 0 && index < count;
  }

  for (let offset: number = 0; offset < indices.length; offset += 3) {
    const a: number = indices[offset]!;
    const b: number = indices[offset + 1]!;
    const c: number = indices[offset + 2]!;
    if (
      !valid(a) || !valid(b) || !valid(c) ||
      a === b || a === c || b === c
    )
      throw new RangeError(
        `soft body "${id}" has an invalid triangle at index ${offset}`,
      );
    const ax: number = rest[b * 3]! - rest[a * 3]!;
    const ay: number = rest[b * 3 + 1]! - rest[a * 3 + 1]!;
    const az: number = rest[b * 3 + 2]! - rest[a * 3 + 2]!;
    const bx: number = rest[c * 3]! - rest[a * 3]!;
    const by: number = rest[c * 3 + 1]! - rest[a * 3 + 1]!;
    const bz: number = rest[c * 3 + 2]! - rest[a * 3 + 2]!;
    const area: number = Math.hypot(
      ay * bz - az * by,
      az * bx - ax * bz,
      ax * by - ay * bx,
    );
    if (!(area > 0 && area < Infinity))
      throw new RangeError(
        `soft body "${id}" has a degenerate rest triangle at index ${offset}`,
      );
    used[c] = 1;
    used[b] = 1;
    used[a] = 1;
    collected?.triangles.push([a, b, c]);
    side(a, b, c);
    side(b, c, a);
    side(c, a, b);
  }
  if (used.includes(0))
    throw new RangeError(`soft body "${id}" has an unused cloth particle`);
  return shortest;
}

interface IIncidentEdge {
  forward: boolean;
  opposite: number;
  shared: boolean;
}
