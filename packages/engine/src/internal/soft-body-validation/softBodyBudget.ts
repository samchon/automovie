import type {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBudget,
  IAutoMovieSoftSkin,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import { softBodyTravelNumber } from "../soft-body-solver/softBodyTravelNumber";
import type {
  IIndexedSoftClothTopology,
} from "../soft-body-topology/IIndexedSoftClothTopology";
import {
  prepareIndexedSoftCloth,
} from "../soft-body-topology/prepareIndexedSoftCloth";

/**
 * Measure declared cloth topology, final state bytes and worst-case neighbour
 * gathers without integrating a frame. The report counts two output xyz
 * arrays, not every solver working buffer or supplied moving-boundary
 * record.
 */
export function softBodyBudget(
  domain: ISoftBodyDomainOrCloth,
): IAutoMovieSoftBodyBudget {
  if (!("lattice" in domain)) {
    const topology: IIndexedSoftClothTopology = prepareIndexedSoftCloth(
      domain,
    );
    const particles: number = domain.mass.length;
    const structural: number = topology.edges.length;
    const triangles: number = topology.triangles.length;
    const dihedral: number = domain.solver.dihedralCompliance === undefined
      ? 0
      : topology.bends.length / 4;
    const sweeps: number = domain.solver.iterations * domain.solver.maxSteps;
    const pairs: number = (domain.contact ?? null) === null || !domain.selfCollision
      ? 0
      : triangles * (particles - 3) + (structural * (structural - 1)) / 2;
    return {
      domain: domain.id,
      particles,
      triangles,
      structural,
      shear: 0,
      bend: 0,
      dihedral,
      tethers: 0,
      skinned: 0,
      skinWeights: 0,
      colliders: domain.colliders.length,
      stateBytes: 8 * 6 * particles,
      maxSteps: domain.solver.maxSteps,
      worstCaseGathers: (2 * structural + 4 * dihedral) * sweeps,
      worstCaseSelfContactPairs: pairs * sweeps,
      travel: (domain.solver.fixedStepDuration * domain.solver.referenceSpeed) / topology.shortest,
    };
  }
  const columns: number = domain.lattice.columns;
  const rows: number = domain.lattice.rows;
  const particles: number = columns * rows;
  /*
   * Count axis starts that admit a neighbour at the given lattice reach; a
   * too-short axis contributes zero edges.
   */
  function span(length: number, reach: number): number {
    return length > reach ? length - reach : 0;
  }
  const quads: number = span(columns, 1) * span(rows, 1);
  const structural: number = span(columns, 1) * rows + columns * span(rows, 1);
  const shear: number = 2 * quads;
  const sheet: boolean = columns > 1 && rows > 1;
  const dihedral: number =
    sheet && (domain.solver.compliance?.dihedral ?? null) !== null
      ? quads +
        span(columns, 1) * span(rows, 2) +
        span(columns, 2) * span(rows, 1)
      : 0;
  const bend: number =
    dihedral === 0 ? span(columns, 2) * rows + columns * span(rows, 2) : 0;

  const fixed: number = domain.anchors.filter(
    (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding === undefined,
  ).length;
  const tethers: number =
    (domain.tethers ?? null) === null || domain.anchors.length === 0
      ? 0
      : particles - (fixed > 0 ? fixed : 1);
  const skin: IAutoMovieSoftSkin | null = domain.skin ?? null;
  const skinned: number = skin === null ? 0 : skin.particles.length;
  const skinWeights: number =
    skin === null
      ? 0
      : skin.particles.reduce(
          (sum: number, entry: IAutoMovieSoftSkin.IParticle): number =>
            sum + entry.weights.length,
          0,
        );

  const selfContact: boolean =
    (domain.contact ?? null) !== null && domain.selfCollision;
  let pairs: number = 0;
  if (selfContact) {
    if (sheet) {
      const edges: number = structural + quads;
      pairs = 2 * quads * (particles - 3) + (edges * (edges - 1)) / 2;
    } else if (particles > 3) pairs = ((particles - 2) * (particles - 3)) / 2;
  }
  return {
    domain: domain.id,
    particles,
    triangles: 2 * quads,
    structural,
    shear,
    bend,
    dihedral,
    tethers,
    skinned,
    skinWeights,
    colliders: domain.colliders.length,
    stateBytes: 8 * 6 * particles,
    maxSteps: domain.solver.maxSteps,
    worstCaseGathers:
      (2 * (structural + shear + bend + tethers) + 4 * dihedral + skinned) *
      domain.solver.iterations *
      domain.solver.maxSteps,
    worstCaseSelfContactPairs:
      pairs * domain.solver.iterations * domain.solver.maxSteps,
    travel: softBodyTravelNumber(domain),
  };
}
