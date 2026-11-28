import {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBudget,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftSkin,
} from "@automovie/interface";

import { softBodyTravelNumber } from "./softBodyTravelNumber";

/*
 * Measure declared cloth topology, final state bytes and worst-case neighbour
 * gathers without integrating a frame. The report counts two output xyz arrays,
 * not every solver working buffer or supplied moving-boundary record.
 *
 * The counts follow the solve in `simulateSoftBodyCore`: a sheet's dihedral
 * bends (`softBodyDihedralBends`) replace its second-neighbour distance bend;
 * a tether binds every free particle, and the fewest particles held at once
 * are the static anchors, or one moving anchor when there is none, since the
 * lattice's edges reach every particle from any held one; the skin projects
 * each skinned particle once per sweep and blends each of its weights once per
 * step.
 */
export function softBodyBudget(
  domain: IAutoMovieSoftBodyDomain,
): IAutoMovieSoftBodyBudget {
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

  // A cord's self-contact pairs every two segments that share no particle.
  const segments: number = particles - 1;
  const selfContact: boolean =
    (domain.contact ?? null) !== null &&
    domain.selfCollision &&
    (columns === 1 || rows === 1);
  const pairs: number =
    selfContact && segments > 2 ? ((segments - 1) * (segments - 2)) / 2 : 0;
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
