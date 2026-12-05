import {
  type AutoMovieHumanoidBone,
  type IAutoMovieApplySoftBodyFriction,
  type IAutoMovieGatherSoftBodyCorrections,
  type IAutoMovieIndexedSoftCloth,
  type IAutoMovieProjectSoftClothSelfContact,
  type IAutoMovieProjectSoftCordSelfContact,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedBone,
  type IAutoMovieResolvedBones,
  type IAutoMovieSimulateWearableSoftBody,
  type IAutoMovieSoftAerodynamics,
  type IAutoMovieSoftAnchor,
  type IAutoMovieSoftAnchorBinding,
  type IAutoMovieSoftAnchorPose,
  type IAutoMovieSoftBodyBoundarySample,
  type IAutoMovieSoftBodyBudget,
  type IAutoMovieSoftBodyDomain,
  type IAutoMovieSoftBodyHeldLoads,
  type IAutoMovieSoftBodyObserver,
  type IAutoMovieSoftBodyResolvedAnchor,
  type IAutoMovieSoftBodyResolvedCapsule,
  type IAutoMovieSoftBodyState,
  type IAutoMovieSoftBodySurface,
  type IAutoMovieSoftBodySurfaceGeometry,
  type IAutoMovieSoftCollider,
  type IAutoMovieSoftColliderBodyCapsule,
  type IAutoMovieSoftColliderBox,
  type IAutoMovieSoftColliderPlane,
  type IAutoMovieSoftColliderSphere,
  type IAutoMovieSoftCompliance,
  type IAutoMovieSoftContact,
  type IAutoMovieSoftNamedState,
  type IAutoMovieSoftNodeTransform,
  type IAutoMovieSoftPressure,
  type IAutoMovieSoftSkin,
  type IAutoMovieSoftTethers,
  type IAutoMovieSoftWind,
  type IAutoMovieSolveSoftBodyCompliantSweep,
  type IAutoMovieValidateSoftBodyDomain,
  type IAutoMovieValidation,
  type IAutoMovieValidationFailure,
  type IAutoMovieVector3,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieViolationCollector,
  type IAutoMovieWearableSoftActorPose,
  type IAutoMovieWearableSoftFrame,
  type IAutoMovieWearableSoftResult,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../kinematics/AutoMovieEngineBoneNames";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineWind } from "../physics/AutoMovieEngineWind";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineSoftBodyNeighbours } from "./AutoMovieEngineSoftBodyNeighbours";
import { AutoMovieEngineSoftMaxColliders } from "./AutoMovieEngineSoftMaxColliders";
import { AutoMovieEngineSoftMaxIterations } from "./AutoMovieEngineSoftMaxIterations";
import { AutoMovieEngineSoftMaxParticles } from "./AutoMovieEngineSoftMaxParticles";
import { AutoMovieEngineSoftMaxSteps } from "./AutoMovieEngineSoftMaxSteps";
import { prepareIndexedClothSelfContact } from "../internal/soft-body-contact/prepareIndexedClothSelfContact";
import type { ISoftBodySkinProjection } from "../internal/soft-body-skin/ISoftBodySkinProjection";
import type { ISoftBodySkinTargets } from "../internal/soft-body-skin/ISoftBodySkinTargets";
import { prepareProjectSoftBodySkin } from "../internal/soft-body-skin/prepareProjectSoftBodySkin";
import { prepareSoftBodySkinTargets } from "../internal/soft-body-skin/prepareSoftBodySkinTargets";
import type { ISoftBodyTetherState } from "../internal/soft-body-tethers/ISoftBodyTetherState";
import { prepareSoftBodyTethers } from "../internal/soft-body-tethers/prepareSoftBodyTethers";
import type { IIndexedSoftClothTopology } from "../internal/soft-body-topology/IIndexedSoftClothTopology";
import type { ISoftClothEdge } from "../internal/soft-body-topology/ISoftClothEdge";
import { prepareIndexedSoftCloth } from "../internal/soft-body-topology/prepareIndexedSoftCloth";
import { shortestIndexedSoftClothRest } from "../internal/soft-body-topology/shortestIndexedSoftClothRest";
import { prepareProjectSoftBodyTethers } from "../internal/soft-body-tethers/prepareProjectSoftBodyTethers";
import { prepareSoftBodyAerodynamics } from "../internal/soft-body-aerodynamics/prepareSoftBodyAerodynamics";
import { prepareSoftBodyDihedralAngle } from "../internal/soft-body-bending/prepareSoftBodyDihedralAngle";
import { prepareSoftBodyDihedralGradient } from "../internal/soft-body-bending/prepareSoftBodyDihedralGradient";
import { prepareSoftBodyPressure } from "../internal/soft-body-volume/prepareSoftBodyPressure";
import { prepareSoftBodySkinOffsets } from "../internal/soft-body-skin/prepareSoftBodySkinOffsets";
import { prepareSoftClothSelfContact } from "../internal/soft-body-contact/prepareSoftClothSelfContact";
import { prepareSolveSoftBodyDihedralSweep } from "../internal/soft-body-bending/prepareSolveSoftBodyDihedralSweep";
import { prepareSoftBodyClosedVolume } from "../internal/soft-body-volume/prepareSoftBodyClosedVolume";
import { softBodyDihedralBends } from "../internal/soft-body-bending/softBodyDihedralBends";
import { validateSoftAnchors } from "../internal/soft-body-skin/validateSoftAnchors";
import { validateSoftBounded } from "../internal/soft-body-skin/validateSoftBounded";
import { validateSoftSkin } from "../internal/soft-body-skin/validateSoftSkin";

/*
 * The loads of a solve with no multipliers to read them from.
 */
const EMPTY: readonly (IAutoMovieVector3 | undefined)[] = [];

type ISoftDomain = IAutoMovieSoftBodyDomain | IAutoMovieIndexedSoftCloth;

/** Number of indexed or row-major physical particles. */
function softBodyParticleCount(domain: ISoftDomain): number {
  return "lattice" in domain
    ? domain.lattice.columns * domain.lattice.rows
    : domain.mass.length;
}

function onEndRow(row: number, rows: number): boolean {
  return row === 0 || row === rows - 1;
}

/** The two oriented surface triangles of every lattice quad, in row order. */
function softBodyTriangleIndices(columns: number, rows: number): number[] {
  const indices: number[] = [];
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column + 1 < columns; ++column) {
      const here: number = row * columns + column;
      const ahead: number = here + columns;
      indices.push(here, ahead, here + 1, here + 1, ahead, ahead + 1);
    }
  return indices;
}

/** Public operations for Auto Movie Engine Soft Body. */
export namespace AutoMovieEngineSoftBody {
  /**
   * Prepare Coulomb friction for one particle a collider has just pushed out,
   * in place: the position-based friction of Macklin, Müller, Chentanez and Kim
   * 2014 ("Unified particle physics for real-time applications", ACM TOG
   * 33(4):153, section 6.1), with one coefficient for sticking and sliding.
   *
   * The collider's push (the predicted position after contact projection less
   * the one before it) gives the contact normal and the penetration depth d.
   * The particle's travel over the step (its predicted position less its
   * position at the step's start) is split into its part along the normal and
   * its tangential part t. A tangential travel shorter than mu d is removed
   * entirely, so the particle sticks; a longer one is shortened by mu d, so it
   * slides against a force bounded by mu times the normal one. The collider is
   * taken as still over the step: a static collider is, and a moving body
   * capsule's own travel is not subtracted, so friction against a moving limb
   * drags the cloth toward rest rather than along with the limb.
   *
   * @param friction The coefficient.
   * @returns The friction of one particle, given the buffers and its position
   *   before projection.
   */
  export function prepareApplySoftBodyFriction(
    friction: number,
  ): (
    moment: Omit<IAutoMovieApplySoftBodyFriction.IProps, "friction">,
  ) => void {
    return (
      moment: Omit<IAutoMovieApplySoftBodyFriction.IProps, "friction">,
    ): void => {
      if (friction === 0) return;
      const { predicted, position, before }: typeof moment = moment;
      const base: number = moment.particle * 3;
      const push: number[] = [0, 1, 2].map(
        (axis: number): number => predicted[base + axis] - before[axis]!,
      );
      const depth: number = Math.hypot(push[0]!, push[1]!, push[2]!);
      if (depth === 0) return;
      const n: number[] = push.map((v: number): number => v / depth);
      const travel: number[] = [0, 1, 2].map(
        (axis: number): number => predicted[base + axis] - position[base + axis],
      );
      const along: number =
        travel[0]! * n[0]! + travel[1]! * n[1]! + travel[2]! * n[2]!;
      const tangent: number[] = travel.map(
        (v: number, axis: number): number => v - along * n[axis]!,
      );
      const slide: number = Math.hypot(tangent[0]!, tangent[1]!, tangent[2]!);
      if (slide === 0) return;
      const limit: number = friction * depth;
      const keep: number = slide < limit ? 1 : limit / slide;
      for (let axis: number = 0; axis < 3; ++axis)
        predicted[base + axis] -= keep * tangent[axis]!;
    };
  }

  /**
   * Prepare one simultaneous Jacobi distance-constraint correction for every
   * particle.
   *
   * @param props The lattice, its valences, its rest lengths and its
   *   stiffnesses.
   * @returns Each particle's correction, row-major `[x, y, z, ...]`, at given
   *   predicted positions and inverse masses.
   */
  export function prepareGatherSoftBodyCorrections(
    props: Pick<
      IAutoMovieGatherSoftBodyCorrections.IProps,
      "columns" | "rows" | "valence" | "restLength" | "stiffness"
    >,
  ): (
    moment: Pick<
      IAutoMovieGatherSoftBodyCorrections.IProps,
      "predicted" | "inverseMass"
    >,
  ) => Float64Array<ArrayBufferLike> {
    const edges: ISoftBodyEdge[][] = softBodyEdges(
      props.columns,
      props.rows,
      props.restLength,
    );
    const inverses: number[] = edges.map(
      (_: ISoftBodyEdge[], particle: number): number =>
        props.valence[particle] === 0 ? 0 : 1 / props.valence[particle],
    );
    const slots: number[] = AutoMovieEngineSoftBodyNeighbours.map(
      (neighbour): number => 3 * foldSlot(neighbour),
    );
    return (
      moment: Pick<
        IAutoMovieGatherSoftBodyCorrections.IProps,
        "predicted" | "inverseMass"
      >,
    ): Float64Array<ArrayBufferLike> => {
      const { predicted, inverseMass }: typeof moment = moment;
      const correction: Float64Array<ArrayBuffer> = new Float64Array(
        edges.length * 3,
      );
      // Six mirror-partner slots of three components each, in the order the family
      // fold below adds them: structural along the lattice's two axes, the lower
      // and upper diagonal pairs, and bending along the two axes.
      const fold: Float64Array<ArrayBuffer> = new Float64Array(18);
      for (const [particle, around] of edges.entries()) {
        const base: number = particle * 3;
        const inverse: number = inverses[particle]!;
        if (inverseMass[particle] === 0 || inverse === 0) continue;
        fold.fill(0);
        for (const { at, other, rest, family } of around) {
          const dx: number = predicted[other * 3] - predicted[base];
          const dy: number = predicted[other * 3 + 1] - predicted[base + 1];
          const dz: number = predicted[other * 3 + 2] - predicted[base + 2];
          const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (length === 0) continue;
          const share: number =
            inverseMass[particle] / (inverseMass[particle] + inverseMass[other]);
          const factor: number =
            (props.stiffness[family] * share * (length - rest)) / length;
          const slot: number = slots[at]!;
          fold[slot] += factor * dx;
          fold[slot + 1] += factor * dy;
          fold[slot + 2] += factor * dz;
        }
        for (let axis: number = 0; axis < 3; ++axis)
          correction[base + axis] =
            (fold[axis] +
              fold[3 + axis] +
              (fold[6 + axis] + fold[9 + axis]) +
              (fold[12 + axis] + fold[15 + axis])) *
            inverse;
      }
      return correction;
    };
  }

  /**
   * Identify whether a typed domain declares any moving anchor binding,
   * body-capsule collider or skin. The declaration test does not resolve a
   * pose, certify samples or start a live solver.
   */
  export function productionSoftBodyUsesMovingBoundary(
    domain: Pick<IAutoMovieSoftBodyDomain, "anchors" | "colliders" | "skin">,
  ): boolean {
    return (
      (domain.skin ?? null) !== null ||
      domain.anchors.some(
        (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
      ) ||
      domain.colliders.some(
        (collider: IAutoMovieSoftCollider): boolean =>
          collider.kind === "body-capsule",
      )
    );
  }

  /**
   * Prepare the projection of detected nonadjacent cord-segment penetrations
   * along the line between their closest points, with Coulomb friction, in place
   * on predicted positions. One ordered pass does not certify separation of
   * every pair.
   *
   * A cord is a one-wide lattice, its particles in index order along it and
   * segment s joining particles s and s + 1. Each segment is a capsule of the
   * domain's `thickness` (its radius). For two segments, the closest points p =
   * a0 + s (a1 - a0) and q = b0 + t (b1 - b0) come from the clamped
   * segment-segment solution of Ericson ("Real-Time Collision Detection", 2005,
   * section 5.1.9). The non-penetration constraint C = |p - q| - 2r (r the
   * radius) has gradients (1 - s) n and s n on a0 and a1 and -(1 - t) n and -t
   * n on b0 and b1, n the unit direction from q to p; an active one (C < 0) is
   * projected as a position-based constraint with those gradients and the
   * particles' inverse masses (Müller, Heidelberger, Hennix and Ratcliff 2007,
   * "Position based dynamics", section 3.3).
   *
   * Friction is the position-based Coulomb model of Macklin, Müller, Chentanez
   * and Kim 2014 ("Unified particle physics for real-time applications", ACM
   * TOG 33(4):153, section 6.1), with one coefficient for sticking and sliding:
   * the relative tangential displacement of the two closest points over the
   * step is removed entirely while it is under mu times the penetration depth,
   * and shortened by mu times the depth above it, distributed over the four
   * particles as the normal correction is.
   *
   * Candidate pairs come from a uniform grid whose cell is the longest segment
   * plus two radii, so two segments within two radii of each other have
   * midpoints in neighbouring cells. The 27-cell query follows
   * PositionBasedDynamics `aa62c44f`, `Simulation/NeighborhoodSearchSpatialHashing.cpp`
   * (Teschner et al. 2003). The grid snapshots candidate positions at the
   * start of the pass. A distant axis uses a local origin fixed for that
   * pass so translation does not erase midpoint precision. Read each source
   * segment's current cell before its query, then project the candidates in
   * ascending segment order.
   * Closest-point coincidence has no separating direction and is skipped.
   * The declared `dt * referenceSpeed <= thickness`
   * admission bound does not clamp actual particle speed; this discrete
   * projection is not continuous collision detection and cannot rule out
   * tunnelling.
   *
   * @param props The cord's particle count and its contact.
   * @returns How many pairs were in contact, given the previous and predicted
   *   positions and the inverse masses.
   */
  export function prepareProjectSoftCordSelfContact(
    props: Pick<
      IAutoMovieProjectSoftCordSelfContact.IProps,
      "count" | "radius" | "friction"
    >,
  ): (
    moment: Pick<
      IAutoMovieProjectSoftCordSelfContact.IProps,
      "position" | "predicted" | "inverseMass"
    >,
  ) => number {
    const segments: number = props.count - 1;
    const reach: number = 2 * props.radius;
    const separate: (moment: IPair, a: number, b: number) => boolean =
      prepareSeparate(reach, props.friction);
    return (
      moment: Pick<
        IAutoMovieProjectSoftCordSelfContact.IProps,
        "position" | "predicted" | "inverseMass"
      >,
    ): number => {
      // The pair projection reads the positions and the inverse masses from
      // `moment`; the grid needs only the predicted positions.
      const { predicted }: typeof moment = moment;
      if (segments < 3) return 0;

      // The grid: a cell the longest segment plus two radii wide.
      let longest: number = 0;
      for (let s: number = 0; s < segments; ++s)
        longest = Math.max(longest, distance(predicted, s, s + 1));
      const cell: number = longest + reach;
      const originX: number = cordGridOrigin(predicted[0]!, cell, segments);
      const originY: number = cordGridOrigin(predicted[1]!, cell, segments);
      const originZ: number = cordGridOrigin(predicted[2]!, cell, segments);
      // Every candidate's coordinates are read before any pair is separated.
      const grid: Map<number, Map<number, Map<number, number[]>>> = new Map();
      for (let b: number = 2; b < segments; ++b) {
        const x: number = cellIndex(predicted, cell, b, 0, originX);
        const y: number = cellIndex(predicted, cell, b, 1, originY);
        const z: number = cellIndex(predicted, cell, b, 2, originZ);
        let rows: Map<number, Map<number, number[]>> | undefined = grid.get(x);
        if (rows === undefined) {
          rows = new Map();
          grid.set(x, rows);
        }
        let slices: Map<number, number[]> | undefined = rows.get(y);
        if (slices === undefined) {
          slices = new Map();
          rows.set(y, slices);
        }
        let bucket: number[] | undefined = slices.get(z);
        if (bucket === undefined) {
          bucket = [];
          slices.set(z, bucket);
        }
        bucket.push(b);
      }

      const xs: number[] = [];
      const ys: number[] = [];
      const zs: number[] = [];
      const candidates: number[] = [];
      let contacts: number = 0;
      for (let a: number = 0; a + 2 < segments; ++a) {
        const minimum: number = a + 2;
        cordCellNeighbours(cellIndex(predicted, cell, a, 0, originX), xs);
        cordCellNeighbours(cellIndex(predicted, cell, a, 1, originY), ys);
        cordCellNeighbours(cellIndex(predicted, cell, a, 2, originZ), zs);
        candidates.length = 0;
        let first: readonly number[] | undefined;
        for (const x of xs) {
          const rows: Map<number, Map<number, number[]>> | undefined =
            grid.get(x);
          if (rows === undefined) continue;
          for (const y of ys) {
            const slices: Map<number, number[]> | undefined = rows.get(y);
            if (slices === undefined) continue;
            for (const z of zs) {
              const bucket: number[] | undefined = slices.get(z);
              if (bucket === undefined || bucket[bucket.length - 1]! < minimum)
                continue;
              if (first === undefined) {
                first = bucket;
                continue;
              }
              if (candidates.length === 0)
                appendCordCandidates(first, minimum, candidates);
              appendCordCandidates(bucket, minimum, candidates);
            }
          }
        }
        if (first === undefined) continue;
        if (candidates.length === 0) {
          // The only contributing bucket already stores the eligible suffix
          // in the required segment order.
          let start: number = first.length - 1;
          while (start > 0 && first[start - 1]! >= minimum) --start;
          for (let i: number = start; i < first.length; ++i)
            if (separate(moment, a, first[i]!)) ++contacts;
          continue;
        }
        candidates.sort((a: number, b: number): number => a - b);
        for (const b of candidates) if (separate(moment, a, b)) ++contacts;
      }
      return contacts;
    };
  }

  /**
   * Prepare one swept self-contact pass over a sheet.
   *
   * Project predicted positions at point–triangle and edge–edge contacts with
   * a gap of twice the half thickness and mass-weighted Coulomb friction. Bounds
   * are refitted at the start of the pass. Further passes can resolve contacts
   * introduced by its corrections. Use the cord projector for one-wide lattices.
   *
   * @see https://graphics.stanford.edu/papers/cloth-sig02/ Sections 6 and 7.1.
   * @throws RangeError for dimensions outside the lattice budget, nonpositive
   * half thickness or negative friction.
   */
  export function prepareProjectSoftClothSelfContact(
    props: Pick<
      IAutoMovieProjectSoftClothSelfContact.IProps,
      "columns" | "rows" | "thickness" | "friction"
    >,
  ): (
    moment: Pick<
      IAutoMovieProjectSoftClothSelfContact.IProps,
      "position" | "predicted" | "inverseMass"
    >,
  ) => IAutoMovieProjectSoftClothSelfContact.IResult {
    return prepareSoftClothSelfContact(props)();
  }

  /**
   * Prepare the volume a closed sheet encloses, as a balloon's.
   *
   * Wrap the columns and close the ends using the pressure closure. Without
   * a pressure declaration, use tube caps. An inside-out surface reads negative.
   *
   * Follows JoltPhysics 7f019b7,
   * `Jolt/Physics/SoftBody/SoftBodyMotionProperties.cpp`, MIT.
   *
   * @param domain The domain, with its `pressure`'s closure.
   * @returns Cubic metres, negative for an inside-out sheet, given the packed
   *   particle positions, world metres.
   */
  export function prepareSoftBodyVolume(
    domain: IAutoMovieSoftBodyDomain,
  ): (position: ArrayLike<number>) => number {
    return prepareSoftBodyClosedVolume(
      domain.lattice.columns,
      domain.lattice.rows,
      domain.pressure?.closure ?? "tube",
    );
  }

  /**
   * Copy the authored ordered production live-soft id list. A repeated id
   * throws; id existence and moving-boundary compatibility belong to shot
   * selection.
   */
  export function readProductionLiveWearableSoftBodies(
    selected: readonly string[],
  ): string[] {
    for (const [index, entry] of selected.entries())
      if (selected.slice(0, index).includes(entry))
        throw new Error(
          `simulation.liveWearableSoftBodies repeats domain id "${entry}".`,
        );
    return [...selected];
  }

  /**
   * Find the shortest horizontal or vertical lattice rest edge; return Infinity
   * for no structural edge or a mismatched coordinate-array length.
   */
  export function shortestRestLength(domain: ISoftDomain): number {
    if (!("lattice" in domain)) return shortestIndexedSoftClothRest(domain);
    const columns: number = domain.lattice.columns;
    const rows: number = domain.lattice.rows;
    if (domain.rest.length !== columns * rows * 3) return Infinity;
    const sphere: boolean = domain.pressure?.closure === "sphere";
    let shortest: number = Infinity;
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const particle: number = row * columns + column;
        if (column + 1 < columns) {
          const length: number = softBodyParticleDistance(
            domain.rest,
            particle,
            particle + 1,
          );
          if (
            length < shortest &&
            !(length === 0 && sphere && onEndRow(row, rows))
          )
            shortest = length;
        }
        if (row + 1 < rows) {
          const length: number = softBodyParticleDistance(
            domain.rest,
            particle,
            particle + columns,
          );
          if (length < shortest) shortest = length;
        }
      }
    return shortest;
  }

  /**
   * Prepare the resolution of admitted node/bone moving anchors, body capsules
   * and the skin actor's bones from complete absolute primary-motion snapshots,
   * and the replay of cloth over them. This exported resolver currently has
   * portable test consumers and no production/viewer live host.
   *
   * @param props The domain, its held state and its place in the budget.
   * @returns The solve at an absolute step, given the frames from zero to it.
   */
  export function prepareSimulateAutoMovieWearableSoftBody(
    props: Omit<IAutoMovieSimulateWearableSoftBody.IProps, "step" | "frames">,
  ): (
    moment: Pick<
      IAutoMovieSimulateWearableSoftBody.IProps,
      "step" | "frames"
    >,
  ) => IAutoMovieWearableSoftResult {
    assertAdmission(props.subjectIndex, props.maxSubjects);
    const movingAnchors: IAutoMovieSoftAnchor[] = props.domain.anchors.filter(
      (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
    );
    const bodyCapsules: IAutoMovieSoftColliderBodyCapsule[] =
      props.domain.colliders.flatMap(
        (
          collider: IAutoMovieSoftCollider,
        ): IAutoMovieSoftColliderBodyCapsule[] =>
          collider.kind === "body-capsule" ? [collider] : [],
      );
    const skin: IAutoMovieSoftSkin | null = props.domain.skin ?? null;
    const skinBones: AutoMovieHumanoidBone[] =
      skin === null ? [] : weightedBones(skin.particles);
    const unmoved: boolean =
      movingAnchors.length === 0 && bodyCapsules.length === 0 && skin === null;

    const nodes: string[] = [];
    const actors: string[] = [];
    const anchors = movingAnchors.map((anchor) => {
      const binding = anchor.binding!;
      const place = binding.kind === "node"
        ? admitWearablePlace(nodes, binding.node)
        : admitWearablePlace(actors, binding.actor);
      return prepareWearableAnchor(anchor, place);
    });
    const capsules = bodyCapsules.map((collider) =>
      prepareWearableCapsule(
        collider,
        admitWearablePlace(actors, collider.actor),
      ),
    );
    const skinPose = skin === null
      ? null
      : prepareSkinPose(
          skin.actor,
          skinBones,
          admitWearablePlace(actors, skin.actor),
        );
    const bindNodes = prepareWearableRecords(
      nodes,
      "node",
      (node: IAutoMovieSoftNodeTransform) => node.node,
    );
    const bindActors = prepareWearableRecords(
      actors,
      "actor",
      (actor: IAutoMovieWearableSoftActorPose) => actor.actor,
    );
    const simulate: (
      step: number,
      boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
    ) => IAutoMovieSoftBodyState = prepareSimulateSoftBodyWithBoundaries(
      props.domain,
      props.state ?? null,
    );
    return (
      moment: Pick<
        IAutoMovieSimulateWearableSoftBody.IProps,
        "step" | "frames"
      >,
    ): IAutoMovieWearableSoftResult => {
      const { step, frames }: typeof moment = moment;
      if (step < 0)
        throw new Error("wearable soft step must be a non-negative integer");
      if (frames.length !== step + 1)
        throw new Error(
          `wearable soft solve needs primary-motion frames 0 through ${step}`,
        );
      if (unmoved)
        throw new Error(
          `soft body "${props.domain.id}" declares no moving boundary; use the static solver`,
        );
      const boundaries: IAutoMovieSoftBodyBoundarySample[] = frames.map(
        (
          frame: IAutoMovieWearableSoftFrame,
          index: number,
        ): IAutoMovieSoftBodyBoundarySample => {
          if (frame.step !== index)
            throw new Error(
              `wearable soft frame[${index}] must name absolute step ${index}`,
            );
          const supplied: IWearableFrame = {
            nodes: bindNodes(frame.nodes, index),
            actors: bindActors(frame.actors, index).map((actor) => {
              if (actor === undefined) return undefined;
              const records: (IAutoMovieResolvedBone | undefined)[] = [];
              const repeated: boolean[] = [];
              for (const bone of actor.bones) {
                const place = AutoMovieEngineBoneIndex[bone.bone];
                repeated[place] ||= records[place] !== undefined;
                records[place] = bone;
              }
              return { records, repeated };
            }),
          };
          return {
            step: index,
            anchors: anchors.map(
              (
                read: (
                  frame: IWearableFrame,
                  step: number,
                ) => IAutoMovieSoftBodyResolvedAnchor,
              ): IAutoMovieSoftBodyResolvedAnchor => read(supplied, index),
            ),
            capsules: capsules.map(
              (
                read: (
                  frame: IWearableFrame,
                  step: number,
                ) => IAutoMovieSoftBodyResolvedCapsule,
              ): IAutoMovieSoftBodyResolvedCapsule => read(supplied, index),
            ),
            ...(skinPose === null
              ? {}
              : { bones: skinPose(supplied, index) }),
          };
        },
      );
      return {
        state: simulate(step, boundaries),
        budget: {
          subjectIndex: props.subjectIndex,
          maxSubjects: props.maxSubjects,
          anchorsPerStep: movingAnchors.length,
          capsulesPerStep: bodyCapsules.length,
          bonesPerStep: skinBones.length,
          boundaryRecords:
            boundaries.length *
            (movingAnchors.length + bodyCapsules.length + skinBones.length),
        },
      };
    };
  }

  /**
   * Measure declared cloth topology, final state bytes and worst-case neighbour
   * gathers without integrating a frame. The report counts two output xyz
   * arrays, not every solver working buffer or supplied moving-boundary
   * record.
   */
  export function softBodyBudget(
    domain: ISoftDomain,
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

  /**
   * Prepare the force each held particle (an anchor, of zero inverse mass) bears
   * from the compliant constraints that tie it to the rest of the lattice, at
   * the end of a step: the pull a hand holding a cord's end feels.
   *
   * In XPBD a constraint's force is its gradient times its multiplier over the
   * step squared (Macklin, Müller and Chentanez 2016, MIG 2016, equation 9's
   * relation f = grad C^T lambda / dt^2). For an edge from particle i to k with
   * unit direction n from k to i, the force on k is -lambda n / dt^2; a
   * stretched edge has a negative multiplier, so the force points from the held
   * particle into the body that hangs from it. A tether pulls its held root the
   * same way, and a dihedral bend pushes each of its held particles with lambda
   * grad / dt^2. Every direction is read at the step's final positions, where
   * the last sweep left the constraint.
   *
   * @param props The lattice, the rest lengths, the step, and the bends when
   *   declared.
   * @returns The force on every held particle that a constraint pulls, newtons,
   *   world frame, by particle, given the step's positions, the inverse masses,
   *   the multipliers, and the tethers when declared.
   */
  export function prepareSoftBodyHeldLoads(
    props: ISoftBodyHeldLoadsProps,
  ): (moment: ISoftBodyHeldLoadsMoment) => readonly (
    | IAutoMovieVector3
    | undefined
  )[] {
    return prepareHeldLoads(
      softBodyEdges(props.columns, props.rows, props.restLength),
      props.dt,
      props.vertices ?? [],
    );
  }

  /** What every step of a held load shares. */
  export interface ISoftBodyHeldLoadsProps extends Pick<
    IAutoMovieSoftBodyHeldLoads.IProps,
    "columns" | "rows" | "restLength" | "dt"
  > {
    /** The dihedral bends' particles, four a bend; null without bends. */
    vertices: Int32Array<ArrayBufferLike> | null;
  }

  /** What one step of a held load reads. */
  export interface ISoftBodyHeldLoadsMoment extends Pick<
    IAutoMovieSoftBodyHeldLoads.IProps,
    "position" | "inverseMass" | "lambda" | "tethers"
  > {
    /** The dihedral bends' multipliers, one a bend. */
    bendLambda: Float64Array<ArrayBufferLike>;
  }

  /**
   * Find one row-major particle's ordered lattice neighbour, or -1 beyond the
   * rectangular lattice.
   */
  export function softBodyNeighbourOf(
    columns: number,
    rows: number,
    column: number,
    row: number,
    at: number,
  ): number {
    const neighbourColumn: number = column + AutoMovieEngineSoftBodyNeighbours[at][0];
    const neighbourRow: number = row + AutoMovieEngineSoftBodyNeighbours[at][1];
    if (neighbourColumn < 0 || neighbourColumn >= columns) return -1;
    if (neighbourRow < 0 || neighbourRow >= rows) return -1;
    return neighbourRow * columns + neighbourColumn;
  }

  /**
   * Measure the Euclidean distance between two particle triples in a flat
   * position array.
   */
  export function softBodyParticleDistance(
    values: ArrayLike<number>,
    a: number,
    b: number,
  ): number {
    const dx: number = values[b * 3] - values[a * 3];
    const dy: number = values[b * 3 + 1] - values[a * 3 + 1];
    const dz: number = values[b * 3 + 2] - values[a * 3 + 2];
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Produce a deterministic 32-bit FNV-1a diagnostic of selected numeric cloth
   * fields encoded as little-endian float64 bytes. Equal digests are not proof
   * of equal states: collisions exist and domain/time metadata is omitted.
   */
  export function softBodyStateDigest(state: IAutoMovieSoftBodyState): string {
    const values: number[] = [
      state.step,
      ...state.positions,
      ...state.velocities,
      state.maxSpeed,
      state.maxStrain,
      state.contacts,
    ];
    const view: DataView<ArrayBuffer> = new DataView(new ArrayBuffer(8));
    let hash: number = 0x811c9dc5;
    for (const value of values) {
      view.setFloat64(0, value, true);
      for (let byte: number = 0; byte < 8; ++byte) {
        hash = (hash ^ view.getUint8(byte)) >>> 0;
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
    }
    return hash.toString(16).padStart(8, "0");
  }

  /**
   * Prepare the conversion of shot seconds to a nonnegative absolute step. A
   * fixed 1e-9 step-space allowance handles near-boundary floating rounding; the
   * caller admits positive clock spacing and checks the step budget, which also
   * refuses an unbounded time.
   */
  export function prepareSoftBodyStepAt(
    domain: Pick<ISoftDomain, "solver">,
  ): (t: number) => number {
    const dt: number = domain.solver.fixedStepDuration;
    return (t: number): number =>
      // Pre-roll seconds contribute no elapsed time to the fixed clock.
      Math.floor((t - Math.min(t, 0)) / dt + 1e-9);
  }

  /**
   * Prepare fresh mesh arrays from a solved particle field.
   *
   * Two fixed triangles cover each lattice quad. An indexed cloth keeps its
   * authored triangles and UVs. Zero accumulated normals use +Y. Bounds
   * include indexed triangle vertices; a cord with no quads returns null bounds.
   */
  export function prepareSoftBodySurfaceGeometry(
    domain: IAutoMovieSoftBodySurfaceGeometry.IProps["domain"],
  ): (
    state: IAutoMovieSoftBodySurfaceGeometry.IProps["state"],
  ) => IAutoMovieSoftBodySurface {
    const count: number = softBodyParticleCount(domain);
    let uvs: number[];
    let indices: number[];
    if ("lattice" in domain) {
      const { columns, rows }: IAutoMovieSoftBodyDomain["lattice"] = domain.lattice;
      uvs = [];
      for (let row: number = 0; row < rows; ++row)
        for (let column: number = 0; column < columns; ++column)
          uvs.push(
            columns > 1 ? column / (columns - 1) : 0,
            rows > 1 ? row / (rows - 1) : 0,
          );
      indices = softBodyTriangleIndices(columns, rows);
    } else {
      uvs = domain.uvs?.slice() ?? new Array<number>(2 * count).fill(0);
      indices = domain.indices.slice();
    }
    const triangles: [number, number, number][] = [];
    for (let at = 0; at < indices.length; at += 3)
      triangles.push([
        indices[at]! * 3,
        indices[at + 1]! * 3,
        indices[at + 2]! * 3,
      ]);
    const bounded = [...new Set(indices)].map((vertex) => vertex * 3);

    return (
      state: IAutoMovieSoftBodySurfaceGeometry.IProps["state"],
    ): IAutoMovieSoftBodySurface => {
      const positions: number[] = state.positions.slice();
      const accumulated: Float64Array<ArrayBuffer> = new Float64Array(
        count * 3,
      );
      for (const triangle of triangles) {
        const [a, b, c] = triangle;
        const ux: number = positions[b] - positions[a];
        const uy: number = positions[b + 1] - positions[a + 1];
        const uz: number = positions[b + 2] - positions[a + 2];
        const vx: number = positions[c] - positions[a];
        const vy: number = positions[c + 1] - positions[a + 1];
        const vz: number = positions[c + 2] - positions[a + 2];
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        for (const base of triangle) {
          accumulated[base] += nx;
          accumulated[base + 1] += ny;
          accumulated[base + 2] += nz;
        }
      }
      const normals: number[] = [];
      for (let vertex: number = 0; vertex < count; ++vertex) {
        const nx: number = accumulated[vertex * 3];
        const ny: number = accumulated[vertex * 3 + 1];
        const nz: number = accumulated[vertex * 3 + 2];
        const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (length === 0) normals.push(0, 1, 0);
        else normals.push(nx / length, ny / length, nz / length);
      }

      const low: ISoftBodySurfaceGeometryLow = {
        x: Infinity,
        y: Infinity,
        z: Infinity,
      };
      const high: ISoftBodySurfaceGeometryHigh = {
        x: -Infinity,
        y: -Infinity,
        z: -Infinity,
      };
      for (const base of bounded) {
        const x: number = positions[base];
        const y: number = positions[base + 1];
        const z: number = positions[base + 2];
        low.x = Math.min(low.x, x);
        low.y = Math.min(low.y, y);
        low.z = Math.min(low.z, z);
        high.x = Math.max(high.x, x);
        high.y = Math.max(high.y, y);
        high.z = Math.max(high.z, z);
      }

      return {
        domain: domain.id,
        step: state.step,
        mesh: {
          positions,
          normals,
          uvs: [...uvs],
          indices: [...indices],
          skin: null,
        },
        bounds: indices.length === 0 ? null : { min: low, max: high },
      };
    };
  }

  /**
   * Report dt*declared reference speed divided by the shortest structural rest
   * edge; no-edge Infinity yields zero. This authored travel ratio is an
   * admission heuristic, not a guarantee against collider tunnelling.
   */
  export function softBodyTravelNumber(domain: ISoftDomain): number {
    const shortest: number = shortestRestLength(domain);
    if (shortest === Infinity) return 0;
    return (
      (domain.solver.fixedStepDuration * domain.solver.referenceSpeed) / shortest
    );
  }

  /**
   * Prepare the sweep of compliant distance constraints over a lattice, in place:
   * every edge of the lattice, its row and column neighbours, its diagonals and
   * its second neighbours, projected one after another with its Lagrange
   * multiplier, the extended position-based dynamics of Macklin, Müller and
   * Chentanez 2016 ("XPBD: position-based simulation of compliant constrained
   * dynamics", MIG 2016, pp. 49-54, equations 18 and 17).
   *
   * For an edge between particles i and k with rest length l, the constraint is
   * C = |x_i - x_k| - l, its gradient the unit direction n from k to i, and the
   * time-scaled compliance alpha~ = alpha / dt^2 with alpha the family's
   * compliance in metres per newton. The multiplier's increment is dlambda =
   * (-C
   *
   * - Alpha~ lambda) / (w_i + w_k + alpha~), and the particles move by w_i
   *   dlambda n and -w_k dlambda n, w the inverse masses. Unlike the relaxation
   *   weight of the plain position-based solver, compliance represents a
   *   physical constitutive parameter with explicit step scaling (the paper's
   *   section 4). Finite Gauss-Seidel iteration leaves residual error: four and
   *   sixteen sweeps need not produce identical stretch or bend. Zero
   *   compliance requests an inextensible edge but does not certify
   *   convergence. On a cord, a one-wide lattice, the second neighbours are its
   *   bending constraint in distance form: the distance between the ends of two
   *   consecutive segments, which is regular at a straight rest where the angle
   *   between the segments is not differentiable.
   *
   * Edges are visited in a fixed order (row-major particles, each with the
   * neighbours that follow it in `AutoMovieEngineSoftBodyNeighbours`), so a
   * solve is deterministic. `lambda` holds one multiplier per particle and
   * neighbour slot and is reset by the caller at the start of each step.
   *
   * @param props The lattice, its rest lengths, its compliances and the step.
   * @returns One sweep over the working buffers.
   */
  export function prepareSolveSoftBodyCompliantSweep(
    props: Pick<
      IAutoMovieSolveSoftBodyCompliantSweep.IProps,
      "columns" | "rows" | "restLength" | "compliance" | "dt"
    >,
  ): (
    moment: Pick<
      IAutoMovieSolveSoftBodyCompliantSweep.IProps,
      "predicted" | "inverseMass" | "lambda"
    >,
  ) => void {
    return prepareCompliantSweep(
      softBodyEdges(props.columns, props.rows, props.restLength),
      props.compliance,
      props.dt,
    );
  }

  /**
   * Validate typed soft-body fields, structural rest edges, reference joins and
   * the authored travel heuristic.
   *
   * A travel ratio that overflows still exceeds the travel limit. Its violation
   * has no measured overshoot.
   */
  export function validateSoftBodyDomain(
    props: IAutoMovieValidateSoftBodyDomain.IProps,
  ): IAutoMovieValidation {
    return inspectSoftBodyDomain(props, shortestIndexedSoftClothRest);
  }

  function inspectSoftBodyDomain(
    props: IAutoMovieValidateSoftBodyDomain.IProps,
    readIndexed: (domain: IAutoMovieIndexedSoftCloth) => number,
  ): IAutoMovieValidation {
    const { domain }: typeof props = props;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    if (domain.version !== 1)
      out.push(
        "type",
        `${root}.version`,
        `soft body schema version must be 1, but was ${String(domain.version)}`,
        domain.version,
      );
    if (domain.units !== "meter")
      out.push(
        "type",
        `${root}.units`,
        `soft body units must be "meter", but was ${String(domain.units)}`,
        domain.units,
      );

    const count: number = softBodyParticleCount(domain);
    if ("lattice" in domain) {
      const { columns, rows }: IAutoMovieSoftBodyDomain["lattice"] = domain.lattice;
      validateSoftInteger(
        out,
        `${root}.lattice.columns`,
        "lattice columns",
        columns,
        1,
        Infinity,
      );
      validateSoftInteger(
        out,
        `${root}.lattice.rows`,
        "lattice rows",
        rows,
        1,
        Infinity,
      );
      // The particle cap also applies to products beyond the safe integers.
      if (count > AutoMovieEngineSoftMaxParticles)
        out.push(
          "range",
          `${root}.lattice`,
          `a soft body lattice may hold at most ${AutoMovieEngineSoftMaxParticles} particles, but declared ${count}`,
          count,
          count - AutoMovieEngineSoftMaxParticles,
        );
      if (count < 2)
        out.push(
          "range",
          `${root}.lattice`,
          "a soft body lattice must hold at least two particles, or it carries no constraint at all",
          count,
        );
    }

    validateSoftNumeric(
      out,
      `${root}.solver.fixedStepSeconds`,
      "fixed step",
      domain.solver.fixedStepDuration,
      0,
      true,
      Infinity,
    );
    for (const axis of ["x", "y", "z"] as const)
      validateSoftNumeric(
        out,
        `${root}.solver.gravity.${axis}`,
        `gravity ${axis}`,
        domain.solver.gravity[axis],
        -Infinity,
        false,
        Infinity,
      );
    validateSoftNumeric(
      out,
      `${root}.solver.drag`,
      "drag",
      domain.solver.drag,
      0,
      false,
      Infinity,
    );
    validateSoftInteger(
      out,
      `${root}.solver.iterations`,
      "relaxation iterations",
      domain.solver.iterations,
      1,
      AutoMovieEngineSoftMaxIterations,
    );
    if ("lattice" in domain)
      for (const family of ["structural", "shear", "bend"] as const)
        validateSoftNumeric(
          out,
          `${root}.solver.stiffness.${family}`,
          `${family} stiffness`,
          domain.solver.stiffness[family],
          0,
          false,
          1,
        );
    validateSoftNumeric(
      out,
      `${root}.solver.referenceSpeed`,
      "reference speed",
      domain.solver.referenceSpeed,
      0,
      true,
      Infinity,
    );
    validateSoftInteger(
      out,
      `${root}.solver.maxSteps`,
      "max steps",
      domain.solver.maxSteps,
      1,
      AutoMovieEngineSoftMaxSteps,
    );

    length(out, `${root}.rest`, "rest", domain.rest.length, count * 3);
    length(out, `${root}.mass`, "mass", domain.mass.length, count);
    domain.rest.forEach((value: number, index: number): void =>
      validateSoftNumeric(
        out,
        `${root}.rest[${index}]`,
        "rest coordinate",
        value,
        -Infinity,
        false,
        Infinity,
      ),
    );
    domain.mass.forEach((value: number, index: number): void =>
      validateSoftNumeric(
        out,
        `${root}.mass[${index}]`,
        "particle mass",
        value,
        0,
        true,
        Infinity,
      ),
    );

    // A coincident pair has no direction to project along, so the constraint
    // between them is silently dropped by the solver. Refusing it here is what
    // keeps a mis-generated rest mesh from reading as a panel that simply will
    // not hold together.
    let shortest: number = Infinity;
    if ("lattice" in domain) {
      const { columns, rows }: IAutoMovieSoftBodyDomain["lattice"] = domain.lattice;
      const sphere: boolean = domain.pressure?.closure === "sphere";
      if (domain.rest.length === count * 3)
        for (let row: number = 0; row < rows; ++row)
          for (let column: number = 0; column < columns; ++column) {
            const particle: number = row * columns + column;
            if (column + 1 < columns && !(sphere && onEndRow(row, rows)))
              validateSoftRestCoincidence(out, root, domain, particle, particle + 1);
            if (row + 1 < rows)
              validateSoftRestCoincidence(out, root, domain, particle, particle + columns);
          }
      shortest = shortestRestLength(domain);
    } else {
      try {
        shortest = readIndexed(domain);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        out.push("range", `${root}.indices`, error.message, domain.indices);
      }
      if (domain.uvs !== undefined)
        length(out, `${root}.uvs`, "uvs", domain.uvs.length, count * 2);
    }
    validateSoftCompliance(out, root, domain);
    if ("lattice" in domain) {
      validatePressure(out, root, domain);
      validateAerodynamics(out, root, domain);
    }
    const travel: number = shortest === Infinity
      ? 0
      : (domain.solver.fixedStepDuration * domain.solver.referenceSpeed) / shortest;
    if (travel > 1)
      out.push(
        "range",
        `${root}.solver.fixedStepSeconds`,
        `a position-based step may not travel further than the shortest constraint: dt·referenceSpeed/shortestRestLength <= 1, but the travel number is ${travel}`,
        domain.solver.fixedStepDuration,
        travel === Infinity ? undefined : travel - 1,
      );

    validateSoftAnchors(out, root, domain, count);
    if ("lattice" in domain) validateSoftSkin(out, root, domain, count);

    validateSoftBounded(
      out,
      `${root}.colliders`,
      "colliders",
      domain.colliders.length,
      AutoMovieEngineSoftMaxColliders,
    );
    const colliderIds: string[] = domain.colliders.map(
      (collider: IAutoMovieSoftCollider): string => collider.id,
    );
    domain.colliders.forEach(
      (collider: IAutoMovieSoftCollider, index: number): void => {
        const path: string = `${root}.colliders[${index}]`;
        validateSoftIdentity(
          out,
          path,
          "collider",
          collider.id,
          colliderIds.slice(0, index),
        );
        if (collider.kind === "plane") {
          validateSoftVector(out, `${path}.normal`, collider.normal);
          if (magnitude(collider.normal) === 0)
            out.push(
              "type",
              `${path}.normal`,
              "collider plane normal must be a non-zero vector",
              collider.normal,
            );
          validateSoftNumeric(
            out,
            `${path}.offset`,
            "collider plane offset",
            collider.offset,
            -Infinity,
            false,
            Infinity,
          );
        } else if (collider.kind === "sphere") {
          validateSoftVector(out, `${path}.center`, collider.center);
          validateSoftNumeric(
            out,
            `${path}.radius`,
            "collider radius",
            collider.radius,
            0,
            true,
            Infinity,
          );
        } else if (collider.kind === "box") {
          validateSoftVector(out, `${path}.min`, collider.min);
          validateSoftVector(out, `${path}.max`, collider.max);
          for (const axis of ["x", "y", "z"] as const)
            if (collider.max[axis] <= collider.min[axis])
              out.push(
                "range",
                `${path}.max.${axis}`,
                `collider box max ${axis} must be strictly above its min (${collider.min[axis]})`,
                collider.max[axis],
              );
        } else {
          if (collider.capsule.from === collider.capsule.to)
            out.push(
              "range",
              `${path}.capsule.to`,
              "body-capsule endpoints must name two distinct bones",
              collider.capsule.to,
            );
          validateSoftNumeric(
            out,
            `${path}.capsule.radius`,
            "body-capsule radius",
            collider.capsule.radius,
            0,
            true,
            Infinity,
          );
        }
      },
    );

    // A panel that starts inside furniture is a panel whose first step teleports.
    if (domain.rest.length === count * 3)
      domain.colliders.forEach(
        (collider: IAutoMovieSoftCollider, index: number): void => {
          const embedded = prepareEmbedded(collider);
          for (let particle: number = 0; particle < count; ++particle)
            if (
              embedded({
                x: domain.rest[particle * 3],
                y: domain.rest[particle * 3 + 1],
                z: domain.rest[particle * 3 + 2],
              })
            ) {
              out.push(
                "type",
                `${root}.colliders[${index}]`,
                `rest particle ${particle} starts inside collider "${collider.id}"`,
                particle,
              );
              return;
            }
        },
      );

    if (domain.wind !== null) {
      validateSoftVector(out, `${root}.wind.direction`, domain.wind.direction);
      if (magnitude(domain.wind.direction) === 0)
        out.push(
          "type",
          `${root}.wind.direction`,
          "wind direction must be a non-zero vector",
          domain.wind.direction,
        );
      validateSoftNumeric(
        out,
        `${root}.wind.acceleration`,
        "wind acceleration",
        domain.wind.acceleration,
        -Infinity,
        false,
        Infinity,
      );
      validateSoftNumeric(
        out,
        `${root}.wind.gustAcceleration`,
        "wind gust acceleration",
        domain.wind.gustAcceleration,
        0,
        false,
        Infinity,
      );
      validateSoftNumeric(
        out,
        `${root}.wind.gustHz`,
        "wind gust frequency",
        domain.wind.gustHz,
        0,
        false,
        Infinity,
      );
    }

    return out.toValidation();
  }

  /**
   * Admit a domain's compliance and contact: every compliance not negative, the
   * thickness positive, the friction not negative; and, when a cord asks for
   * self-collision, a step bounded by the cord's thickness.
   *
   * A cord's self-contact is found at the end of a step, so a segment that
   * travels farther than the cord's radius in one step can pass through another
   * between two checks. The domain's declared design speed bounds the travel:
   * `fixedStepSeconds * referenceSpeed <= thickness` is required, the same
   * declared-speed premise the structural travel number rests on. The sheet
   * pass checks swept positions, so this additional bound applies to cords.
   *
   * @param out The collector the domain's validation writes to.
   * @param root The domain's path.
   * @param domain The domain.
   */
  export function validateSoftCompliance(
    out: IAutoMovieViolationAppendSink,
    root: string,
    domain: ISoftDomain,
  ): void {
    const lattice: IAutoMovieSoftBodyDomain | undefined = "lattice" in domain
      ? domain
      : undefined;
    const compliance: IAutoMovieSoftCompliance | null = lattice?.solver.compliance ?? null;
    if (compliance !== null)
      for (const family of ["structural", "shear", "bend"] as const)
        validateSoftNumeric(
          out,
          `${root}.solver.compliance.${family}`,
          `${family} compliance`,
          compliance[family],
          0,
          false,
          Infinity,
        );
    const dihedral: number | null = compliance?.dihedral ?? null;
    if (dihedral !== null) {
      validateSoftNumeric(
        out,
        `${root}.solver.compliance.dihedral`,
        "dihedral compliance",
        dihedral,
        0,
        false,
        Infinity,
      );
      if (lattice !== undefined && (lattice.lattice.columns < 2 || lattice.lattice.rows < 2))
        out.push(
          "type",
          `${root}.solver.compliance.dihedral`,
          "dihedral bending needs a sheet of at least two columns and two rows; a cord bends through `bend`",
          dihedral,
        );
    }
    if (!("lattice" in domain)) {
      validateSoftNumeric(
        out,
        `${root}.solver.stretchCompliance`,
        "stretch compliance",
        domain.solver.stretchCompliance,
        0,
        false,
        Infinity,
      );
      if (domain.solver.dihedralCompliance !== undefined)
        validateSoftNumeric(
          out, `${root}.solver.dihedralCompliance`, "dihedral compliance",
          domain.solver.dihedralCompliance, 0, false, Infinity,
        );
    }
    const contact: IAutoMovieSoftContact | null = domain.contact ?? null;
    if (contact !== null) {
      validateSoftNumeric(
        out,
        `${root}.contact.thickness`,
        "contact thickness",
        contact.thickness,
        0,
        true,
        Infinity,
      );
      validateSoftNumeric(
        out,
        `${root}.contact.friction`,
        "contact friction",
        contact.friction,
        0,
        false,
        Infinity,
      );
    }
    if (!domain.selfCollision || contact === null || !("lattice" in domain)) return;
    const cord: boolean =
      domain.lattice.columns === 1 || domain.lattice.rows === 1;
    if (!cord) return;
    const travel: number =
      domain.solver.fixedStepDuration * domain.solver.referenceSpeed;
    if (travel > contact.thickness)
      out.push(
        "range",
        `${root}.solver.fixedStepSeconds`,
        `a cord's segment may not travel further than its radius in one step: fixedStepSeconds·referenceSpeed <= thickness (${contact.thickness}), but travels ${travel}`,
        domain.solver.fixedStepDuration,
        travel - contact.thickness,
      );
  }

  /** Report an identity that repeats one of its earlier siblings'. */
  export function validateSoftIdentity(
    out: IAutoMovieViolationAppendSink,
    path: string,
    label: string,
    id: string,
    earlier: readonly string[],
  ): void {
    if (earlier.includes(id))
      out.push("type", `${path}.id`, `${label} id "${id}" is duplicated`, id);
  }

  /** Append a type violation for a value outside a safe-integer interval. */
  export function validateSoftInteger(
    out: IAutoMovieViolationAppendSink,
    path: string,
    label: string,
    value: number,
    min: number,
    max: number,
  ): void {
    if (
      value < min ||
      value > max ||
      Math.abs(value) > Number.MAX_SAFE_INTEGER ||
      Math.floor(value) !== value
    )
      out.push(
        "type",
        path,
        `${label} must be an integer within [${min}, ${max}]`,
        value,
      );
  }

  /** Append a range violation for an open/closed interval failure. */
  export function validateSoftNumeric(
    out: IAutoMovieViolationAppendSink,
    path: string,
    label: string,
    value: number,
    min: number,
    exclusive: boolean,
    max: number,
  ): void {
    if ((exclusive ? value <= min : value < min) || value > max)
      out.push(
        "range",
        path,
        `${label} must be within ${exclusive ? "(" : "["}${min}, ${max}]`,
        value,
      );
  }

  /** Report a structural rest edge whose squared displacement vanishes. */
  export function validateSoftRestCoincidence(
    out: IAutoMovieViolationAppendSink,
    root: string,
    domain: IAutoMovieSoftBodyDomain,
    a: number,
    b: number,
  ): void {
    const dx: number = domain.rest[b * 3] - domain.rest[a * 3];
    const dy: number = domain.rest[b * 3 + 1] - domain.rest[a * 3 + 1];
    const dz: number = domain.rest[b * 3 + 2] - domain.rest[a * 3 + 2];
    if (dx * dx + dy * dy + dz * dz !== 0) return;
    out.push(
      "type",
      `${root}.rest[${a * 3}]`,
      `rest particles ${a} and ${b} are coincident, so the constraint between them has no direction`,
      [a, b],
    );
  }

  /**
   * Validate three authored vector components through the shared scalar range
   * policy.
   */
  export function validateSoftVector(
    out: IAutoMovieViolationAppendSink,
    path: string,
    value: IAutoMovieVector3,
  ): void {
    for (const axis of ["x", "y", "z"] as const)
      validateSoftNumeric(
        out,
        `${path}.${axis}`,
        `${axis} component`,
        value[axis],
        -Infinity,
        false,
        Infinity,
      );
  }

  /**
   * Prepare the projection of one unanchored particle through authored static
   * colliders, then a step's resolved moving capsules, preserving the running
   * contact count.
   */
  export function prepareProjectSoftBodyContacts(
    colliders: readonly IAutoMovieSoftCollider[],
  ): (
    capsules: readonly IAutoMovieSoftBodyResolvedCapsule[] | null,
  ) => (
    predicted: Float64Array<ArrayBufferLike>,
    particle: number,
    contacts: number,
  ) => number {
    return prepareSoftBodyContactProjection(colliders);
  }

  /**
   * Prepare the static cloth trajectory, sampled at a shot second by snapping to
   * its fixed-clock step. Negative time samples rest. This public sampling API
   * currently has no production/viewer caller.
   */
  export function prepareSampleSoftBody(
    domain: ISoftDomain,
    state: string | null = null,
  ): (t: number) => IAutoMovieSoftBodyState {
    const stepAt: (t: number) => number = prepareSoftBodyStepAt(domain);
    const simulate: (step: number) => IAutoMovieSoftBodyState =
      prepareSimulateSoftBody(domain, state);
    return (t: number): IAutoMovieSoftBodyState => simulate(stepAt(t));
  }

  /**
   * Prepare the replay of one admitted cloth domain without resolved moving
   * samples, read at an absolute fixed-clock step. Body capsules and a skin are
   * refused. Bound anchors use their static or rest targets. Domain admission
   * is the caller's responsibility. No
   * production/viewer consumer currently invokes this public solver, while
   * portable unit cases exercise its numerical output.
   */
  export function prepareSimulateSoftBody(
    domain: ISoftDomain,
    state: string | null = null,
  ): (step: number) => IAutoMovieSoftBodyState {
    // A domain that needs moving boundaries is refused where it is replayed.
    const unresolved: string | null = domain.colliders.some(
      (collider: IAutoMovieSoftCollider): boolean =>
        collider.kind === "body-capsule",
    )
      ? "body capsules"
      : "lattice" in domain && (domain.skin ?? null) !== null
        ? "its skin"
        : null;
    if (unresolved !== null)
      return (): never => {
      throw new Error(
        `soft body "${domain.id}" needs resolved moving boundaries for ${unresolved}`,
      );
    };
    const simulate: (
      step: number,
      boundaries: readonly IAutoMovieSoftBodyBoundarySample[] | null,
    ) => IAutoMovieSoftBodyState = prepareSimulateSoftBodyCore(domain, state);
    return (step: number): IAutoMovieSoftBodyState => simulate(step, null);
  }

  /**
   * Prepare the integration of an admitted cloth domain from its authored rest
   * boundary, read at one absolute fixed step. Without declared compliance and
   * contact the solve is the plain position-based one, operation for operation.
   * With compliance, each sweep projects prepared edges as compliant
   * constraints with their own multipliers
   * (`prepareSolveSoftBodyCompliantSweep`); with contact, a collider's push is
   * followed by Coulomb friction (`prepareApplySoftBodyFriction`). A body with
   * aerodynamics or pressure receives the corresponding impulses before
   * position prediction.
   * A released moving anchor regains its mass and leaves at its last target
   * velocity. Each position and rate must be representable at the step
   * boundary. An observer reads completed steps and the held particles' loads
   * from the compliant distance constraints.
   *
   * Indexed topology is bound once. Its interior hinges and unique edge
   * constraints share the fixed-step integration and contact projections.
   * A domain's tethers, a sheet's dihedral bends and a skin join each sweep in
   * a fixed order: dihedral bends, the distance sweep, tethers, self-contact,
   * then the skin, so a back stop holds at the end of every sweep. A skin needs
   * `boundaries`.
   */
  export function prepareSimulateSoftBodyCore(
    domain: ISoftDomain,
    state: string | null,
  ): (
    step: number,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[] | null,
    observer?: IAutoMovieSoftBodyObserver | null,
  ) => IAutoMovieSoftBodyState {
    const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
      prepareSoftBodyIntegrator(domain, state, undefined);
    return (
      step: number,
      boundaries: readonly IAutoMovieSoftBodyBoundarySample[] | null,
      observer: IAutoMovieSoftBodyObserver | null = null,
    ): IAutoMovieSoftBodyState => {
      validateSoftBodyStep(domain, step);
      const run: ISoftBodyIntegrator = begin(
        boundaries === null ? null : boundaries[0]!,
      );
      for (let index: number = 1; index <= step; ++index)
        run.advance(boundaries?.[index] ?? null, observer, false);
      return run.read();
    };
  }

  /**
   * Prepare the replay of cloth against a complete resolved moving boundary for
   * every absolute step from zero through the target. Static colliders remain
   * active. Each sample holds every authored moving anchor or releases it, and
   * carries each skin bone once when the domain declares a skin; an observer
   * reads every completed step. This public API currently reaches portable tests
   * through the wearable resolver; no production/viewer host wires that live
   * solver.
   */
  export function prepareSimulateSoftBodyWithBoundaries(
    domain: ISoftDomain,
    state: string | null = null,
  ): (
    step: number,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
    observer?: IAutoMovieSoftBodyObserver | null,
  ) => IAutoMovieSoftBodyState {
    const validate: ReturnType<typeof prepareSoftBodyBoundaryValidation> =
      prepareSoftBodyBoundaryValidation(domain, undefined);
    const simulate: ReturnType<typeof prepareSimulateSoftBodyCore> =
      prepareSimulateSoftBodyCore(domain, state);
    return (
      step: number,
      boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
      observer: IAutoMovieSoftBodyObserver | null = null,
    ): IAutoMovieSoftBodyState => {
      if (boundaries.length !== step + 1)
        throw new Error(
          `soft body "${domain.id}" needs one moving boundary for every step from 0 through ${step}`,
        );
      for (const [index, boundary] of boundaries.entries())
        validate(boundary, index);
      return simulate(step, boundaries, observer);
    };
  }

  /** An independent fixed-step integration of one resolved cloth boundary. */
  export interface ISoftBodyBoundaryIntegration {
    /** The absolute step currently held. */
    readonly step: number;

    /** Read a fresh result for the current step. */
    read(): IAutoMovieSoftBodyState;

    /** Consume the next boundary and optionally save the preceding state. */
    advance(
      boundary: IAutoMovieSoftBodyBoundarySample,
      observer?: IAutoMovieSoftBodyObserver | null,
      keepPrevious?: boolean,
    ): void;

    /** Restore the preceding state saved by the most recent advance. */
    rewind(): void;
  }

  /**
   * Prepare independent integrations from an absolute step-zero boundary.
   * Each advance consumes only the next boundary. It may hold particles with
   * no authored anchor, which leave at their last held velocity when omitted.
   * Authored moving anchors still need an explicit target or release on every
   * step. Saving a preceding state copies the particle buffers once and allows
   * that step to be solved again with a revised boundary. A failure inside the
   * solve ends that integration. Boundary refusals leave it at its last step.
   * An observer may read the opposite normal impulse of capsule projection
   * and its angular impulse about the capsule's segment midpoint.
   * The caller still supplies each capsule's resolved position and may use the
   * impulse to place it at the next step.
   *
   * @param domain The soft body's authored material and collider domain.
   * @param state Named rest state, or null to use the default rest state.
   * @param externalCapsules Ids of independently placed capsules. Every boundary
   *   resolves these ids as well as the domain's authored body-capsule ids.
   */
  export function prepareStepSoftBodyWithBoundaries(
    domain: ISoftDomain,
    state: string | null = null,
    externalCapsules: readonly string[] = [],
  ): (initial: IAutoMovieSoftBodyBoundarySample) => ISoftBodyBoundaryIntegration {
    return prepareBoundaryIntegration(domain, state, externalCapsules);
  }

  /**
   * Admit an indexed cloth and bind its topology for later boundary integration.
   *
   * Other admission checks can run before integration is prepared. Keep the
   * domain's geometry and material unchanged between admission and integration.
   * The prepared topology preserves the constraint order from admission.
   *
   * @param domain The indexed cloth whose rest topology the integrations share.
   * @returns The ordinary domain findings or a builder of independent integrations.
   */
  export function prepareIndexedSoftClothDomain(
    domain: IAutoMovieIndexedSoftCloth,
  ): IAutoMovieValidationFailure | {
    success: true;
    prepareStepWithBoundaries(
      state?: string | null,
      externalCapsules?: readonly string[],
    ): ReturnType<typeof prepareStepSoftBodyWithBoundaries>;
  } {
    let indexed: IIndexedSoftClothTopology | undefined;
    const validation = inspectSoftBodyDomain({ domain }, (cloth) => {
      indexed = prepareIndexedSoftCloth(cloth);
      return indexed.shortest;
    });
    if (!validation.success) return validation;
    if (indexed === undefined) throw new TypeError("Expected an indexed cloth domain");
    return {
      success: true,
      prepareStepWithBoundaries: (state = null, externalCapsules = []) =>
        prepareBoundaryIntegration(domain, state, externalCapsules, indexed),
    };
  }

  function prepareBoundaryIntegration(
    domain: ISoftDomain,
    state: string | null,
    externalCapsules: readonly string[],
    topology?: IIndexedSoftClothTopology,
  ): ReturnType<typeof prepareStepSoftBodyWithBoundaries> {
    const authored: ReadonlySet<number> = new Set(
      domain.anchors.map(
        (anchor: IAutoMovieSoftAnchor): number => anchor.particle,
      ),
    );
    const validate: ReturnType<typeof prepareSoftBodyBoundaryValidation> =
      prepareSoftBodyBoundaryValidation(domain, authored, externalCapsules);
    const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
      prepareSoftBodyIntegrator(
        domain,
        state,
        authored,
        externalCapsules.length > 0,
        topology,
      );
    return (
      initial: IAutoMovieSoftBodyBoundarySample,
    ): ISoftBodyBoundaryIntegration => {
      validate(initial, 0);
      validateSoftBodyStep(domain, 0);
      const run: ISoftBodyIntegrator = begin(initial);
      let rethrow: (() => never) | undefined;
      return {
        get step(): number {
          return run.step;
        },
        read: (): IAutoMovieSoftBodyState => {
          rethrow?.();
          return run.read();
        },
        advance: (
          boundary: IAutoMovieSoftBodyBoundarySample,
          observer: IAutoMovieSoftBodyObserver | null = null,
          keepPrevious: boolean = false,
        ): void => {
          rethrow?.();
          const next: number = run.step + 1;
          validateSoftBodyStep(domain, next);
          validate(boundary, next);
          try {
            run.advance(boundary, observer, keepPrevious);
          } catch (reason) {
            if (run.step !== next)
              rethrow = (): never => {
                throw reason;
              };
            throw reason;
          }
        },
        rewind: (): void => {
          rethrow?.();
          run.rewind();
        },
      };
    };
  }

  /**
   * Allocate the authored rest coordinates with static anchors and one named
   * state's targets applied.
   */
  export function softBodyRestBuffer(
    domain: Pick<ISoftDomain, "id" | "rest" | "anchors" | "states">,
    state: string | null,
  ): Float64Array<ArrayBufferLike> {
    const position: Float64Array<ArrayBuffer> = Float64Array.from(domain.rest);
    const poses: readonly IAutoMovieSoftAnchorPose[] = resolveState(
      domain,
      state,
    );
    for (const anchor of domain.anchors) {
      const moved: IAutoMovieVector3 | undefined = poses
        .filter(
          (pose: IAutoMovieSoftAnchorPose): boolean =>
            pose.anchor === anchor.id,
        )
        .at(-1)?.position;
      const target: IAutoMovieVector3 = moved ??
        anchor.position ?? {
          x: domain.rest[anchor.particle * 3],
          y: domain.rest[anchor.particle * 3 + 1],
          z: domain.rest[anchor.particle * 3 + 2],
        };
      position[anchor.particle * 3] = target.x;
      position[anchor.particle * 3 + 1] = target.y;
      position[anchor.particle * 3 + 2] = target.z;
    }
    return position;
  }

  /**
   * Return fresh plain coordinates for the authored rest mesh with static
   * anchors and one selected state's targets applied. Production furnishing
   * validation consumes this configuration; moving targets require the separate
   * complete-boundary solver.
   */
  export function softBodyRestConfiguration(
    domain: ISoftDomain,
    state: string | null = null,
  ): number[] {
    return Array.from(softBodyRestBuffer(domain, state));
  }

  /**
   * Resolve a shot's share of the authored production-wide live-soft order.
   * Absent selected domains contribute nothing; present static selections and
   * unselected moving domains throw.
   */
  export function selectProductionLiveWearableSoftBodies<
    Domain extends Pick<IAutoMovieSoftBodyDomain, "id" | "anchors" | "colliders">,
  >(
    domains: readonly Domain[],
    selected: readonly string[],
  ): SelectProductionLiveWearableSoftBodiesISelectProductionLiveWearableSoftBodiesResultItem<Domain>[] {
    const ordered: string[] = readProductionLiveWearableSoftBodies(selected);
    for (const [index, domain] of domains.entries()) {
      if (
        domains
          .slice(0, index)
          .some((earlier: Domain): boolean => earlier.id === domain.id)
      )
        throw new Error("Compiled soft-body domain ids must be unique.");
      if (
        productionSoftBodyUsesMovingBoundary(domain) &&
        ordered.includes(domain.id) === false
      )
        throw new Error(
          `Live wearable soft body "${domain.id}" declares a moving boundary but simulation.liveWearableSoftBodies does not select it.`,
        );
    }
    return ordered.flatMap(
      (
        id: string,
        subjectIndex: number,
      ): { domain: Domain; subjectIndex: number; maxSubjects: number }[] => {
        const domain: Domain | undefined = domains.find(
          (candidate: Domain): boolean => candidate.id === id,
        );
        if (domain === undefined) return [];
        if (productionSoftBodyUsesMovingBoundary(domain) === false)
          throw new Error(
            `Live wearable soft body "${id}" is selected for a live solve but declares no moving boundary.`,
          );
        return [{ domain, subjectIndex, maxSubjects: ordered.length }];
      },
    );
  }

  /** One element of the result of `selectProductionLiveWearableSoftBodies`. */
  export interface ISelectProductionLiveWearableSoftBodiesResultItem<
    Domain extends Pick<
      IAutoMovieSoftBodyDomain,
      "id" | "anchors" | "colliders"
    >,
  > {
    /** The selected domain that declares a moving boundary. */
    domain: Domain;

    /** The domain's zero-based place in the production-wide live order. */
    subjectIndex: number;

    /** The number of ids in the production-wide live order. */
    maxSubjects: number;
  }

  /** Bind held-particle loads to prepared distance edges and bend vertices. */
  function prepareHeldLoads(
    edges: readonly (readonly ISoftBodyEdge[])[],
    dt: number,
    vertices: ArrayLike<number>,
  ): (moment: ISoftBodyHeldLoadsMoment) => readonly (IAutoMovieVector3 | undefined)[] {
    const scale: number = 1 / (dt * dt);
    const bends: IHeldBend[] = [];
    for (let at: number = 0; at * 4 < vertices.length; ++at)
      bends.push({
        vertices: [
          vertices[at * 4],
          vertices[at * 4 + 1],
          vertices[at * 4 + 2],
          vertices[at * 4 + 3],
        ],
        gradient: prepareSoftBodyDihedralGradient(
          vertices[at * 4],
          vertices[at * 4 + 1],
          vertices[at * 4 + 2],
          vertices[at * 4 + 3],
        ),
      });
    return (
      moment: ISoftBodyHeldLoadsMoment,
    ): readonly (IAutoMovieVector3 | undefined)[] => {
      const { position, inverseMass }: typeof moment = moment;
      const pulls: IHeldPull[] = [];
      for (const [particle, around] of edges.entries())
        for (const { slot, other } of around) {
          if (other < particle) continue;
          const heldI: boolean = inverseMass[particle] === 0;
          const heldK: boolean = inverseMass[other] === 0;
          if (heldI === heldK) continue;
          const dx: number = position[particle * 3] - position[other * 3];
          const dy: number =
            position[particle * 3 + 1] - position[other * 3 + 1];
          const dz: number =
            position[particle * 3 + 2] - position[other * 3 + 2];
          const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (length === 0) continue;
          const f: number = (moment.lambda[slot] * scale) / length;

          // On i the force is +lambda n / dt^2, on k it is -lambda n / dt^2.
          pulls.push(
            heldI
              ? { particle, x: f * dx, y: f * dy, z: f * dz }
              : { particle: other, x: -f * dx, y: -f * dy, z: -f * dz },
          );
        }

      const tethers: IAutoMovieSoftBodyHeldLoads.ITethers | null =
        moment.tethers ?? null;
      if (tethers !== null)
        for (
          let particle: number = 0;
          particle < tethers.root.length;
          ++particle
        ) {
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
          const dy: number =
            position[particle * 3 + 1] - position[root * 3 + 1];
          const dz: number =
            position[particle * 3 + 2] - position[root * 3 + 2];
          const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (length === 0) continue;
          const f: number = (-tethers.lambda[particle] * scale) / length;
          pulls.push({ particle: root, x: f * dx, y: f * dy, z: f * dz });
        }

      for (const [at, bend] of bends.entries()) {
        const lambda: number = moment.bendLambda[at];
        // As for an edge, a bend wholly free or wholly held ties no held
        // particle to the cloth.
        const held: number = bend.vertices.filter(
          (vertex: number): boolean => inverseMass[vertex] === 0,
        ).length;
        if (lambda === 0 || held === 0 || held === 4) continue;
        const gradient: readonly number[] | null = bend.gradient(position);
        if (gradient === null) continue;
        const f: number = lambda * scale;
        for (const [k, vertex] of bend.vertices.entries())
          if (inverseMass[vertex] === 0)
            pulls.push({
              particle: vertex,
              x: f * gradient[k * 3]!,
              y: f * gradient[k * 3 + 1]!,
              z: f * gradient[k * 3 + 2]!,
            });
      }

      const out: (IAutoMovieVector3 | undefined)[] = [];
      for (const { particle, x, y, z } of pulls) {
        const was: IAutoMovieVector3 = out[particle] ?? { x: 0, y: 0, z: 0 };
        out[particle] = { x: was.x + x, y: was.y + y, z: was.z + z };
      }
      return out;
    };
  }

  /** Bind a distance sweep to fixed edges and step-scaled compliance. */
  function prepareCompliantSweep(
    edges: readonly (readonly ISoftBodyEdge[])[],
    compliance: readonly number[],
    dt: number,
  ): ISoftBodyCompliant["sweep"] {
    const scale: number = 1 / (dt * dt);
    const tildes: number[] = compliance.map(
      (compliance: number): number => compliance * scale,
    );
    return (
      moment: Pick<
        IAutoMovieSolveSoftBodyCompliantSweep.IProps,
        "predicted" | "inverseMass" | "lambda"
      >,
    ): void => {
      const { predicted, inverseMass, lambda }: typeof moment = moment;
      for (const [particle, around] of edges.entries())
        for (const { slot, other, rest, family } of around) {
          // Each edge once: from the particle with the lower index.
          if (other < particle) continue;
          const wi: number = inverseMass[particle];
          const wk: number = inverseMass[other];
          const tilde: number = tildes[family]!;
          if (wi + wk + tilde === 0) continue;
          const dx: number = predicted[particle * 3] - predicted[other * 3];
          const dy: number =
            predicted[particle * 3 + 1] - predicted[other * 3 + 1];
          const dz: number =
            predicted[particle * 3 + 2] - predicted[other * 3 + 2];
          const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (length === 0) continue;
          const delta: number =
            (-(length - rest) - tilde * lambda[slot]) / (wi + wk + tilde);
          lambda[slot] += delta;
          const nx: number = dx / length;
          const ny: number = dy / length;
          const nz: number = dz / length;
          predicted[particle * 3] += wi * delta * nx;
          predicted[particle * 3 + 1] += wi * delta * ny;
          predicted[particle * 3 + 2] += wi * delta * nz;
          predicted[other * 3] -= wk * delta * nx;
          predicted[other * 3 + 1] -= wk * delta * ny;
          predicted[other * 3 + 2] -= wk * delta * nz;
        }
    };
  }

  function validatePressure(
    out: IAutoMovieViolationAppendSink,
    root: string,
    domain: IAutoMovieSoftBodyDomain,
  ): void {
    const pressure: IAutoMovieSoftPressure | null = domain.pressure ?? null;
    if (pressure === null) return;
    validateSoftNumeric(
      out,
      `${root}.pressure.amount`,
      "gas amount times temperature and gas constant",
      pressure.amount,
      0,
      false,
      Infinity,
    );
    validateSoftNumeric(
      out,
      `${root}.pressure.ambient`,
      "ambient pressure",
      pressure.ambient,
      0,
      false,
      Infinity,
    );
    const { columns, rows }: IAutoMovieSoftBodyDomain["lattice"] =
      domain.lattice;
    const minimumRows: number = pressure.closure === "sphere" ? 3 : 2;
    if (columns < 3 || rows < minimumRows) {
      out.push(
        "range",
        `${root}.lattice`,
        `a pressure ${pressure.closure} needs at least three columns and ${minimumRows} rows`,
        domain.lattice,
      );
      return;
    }
    if (
      Number.isInteger(columns) &&
      Number.isInteger(rows) &&
      columns * rows <= AutoMovieEngineSoftMaxParticles &&
      domain.rest.length === 3 * columns * rows
    ) {
      const volume: number = prepareSoftBodyVolume(domain)(domain.rest);
      if (volume <= 0)
        out.push(
          "range",
          `${root}.rest`,
          "a pressure surface must enclose positive signed rest volume in cubic metres",
          volume,
        );
    }
  }

  function validateAerodynamics(
    out: IAutoMovieViolationAppendSink,
    root: string,
    domain: IAutoMovieSoftBodyDomain,
  ): void {
    const aero: IAutoMovieSoftAerodynamics | null = domain.aerodynamics ?? null;
    if (aero === null) return;
    if (domain.lattice.columns < 2 || domain.lattice.rows < 2)
      out.push(
        "range",
        `${root}.lattice`,
        "aerodynamics needs a sheet with at least two columns and two rows",
        domain.lattice,
      );
    for (const coefficient of ["drag", "lift"] as const)
      validateSoftNumeric(
        out,
        `${root}.aerodynamics.${coefficient}`,
        `aerodynamic ${coefficient} coefficient`,
        aero[coefficient],
        0,
        false,
        Infinity,
      );
    const wind: ReturnType<typeof AutoMovieEngineWind.prepare> =
      AutoMovieEngineWind.prepare(aero.wind);
    if (!wind.success)
      out.push(
        "range",
        `${root}.aerodynamics.wind.${wind.axis}`,
        wind.fix,
        wind.value,
      );
  }

  /* Prepare fixed topology and open an independent integration. */
  function prepareSoftBodyIntegrator(
    domain: ISoftDomain,
    state: string | null,
    authored: ReadonlySet<number> | undefined,
    hasExternalCapsules: boolean = false,
    admittedTopology?: IIndexedSoftClothTopology,
  ): (boundary: IAutoMovieSoftBodyBoundarySample | null) => ISoftBodyIntegrator {
    const lattice: IAutoMovieSoftBodyDomain | null = "lattice" in domain
      ? domain
      : null;
    const indexed: IAutoMovieIndexedSoftCloth | null = "lattice" in domain
      ? null
      : domain;
    const topology: IIndexedSoftClothTopology | null =
      indexed === null ? null : admittedTopology ?? prepareIndexedSoftCloth(indexed);
    const columns: number = lattice?.lattice.columns ?? 0;
    const rows: number = lattice?.lattice.rows ?? 0;
    const count: number = softBodyParticleCount(domain);
    const dt: number = domain.solver.fixedStepDuration;
    const aero: IAutoMovieSoftAerodynamics | null = lattice?.aerodynamics ?? null;
    const prepareAerodynamics: ReturnType<
      typeof prepareSoftBodyAerodynamics
    > | null =
      aero === null || (aero.drag === 0 && aero.lift === 0)
        ? null
        : prepareSoftBodyAerodynamics(
            softBodyTriangleIndices(columns, rows),
            count,
            aero,
            dt,
          );
    const pressure: IAutoMovieSoftPressure | null = lattice?.pressure ?? null;
    const preparePressure: ReturnType<typeof prepareSoftBodyPressure> | null =
      pressure === null || (pressure.amount === 0 && pressure.ambient === 0)
        ? null
        : prepareSoftBodyPressure(columns, rows, pressure, dt);
    const damping: number = 1 + dt * domain.solver.drag;

    // Anchors are resolved once: a named state is a boundary condition held for
    // the whole solve, not a keyframe that moves while it is being integrated.
    const declaredState: boolean = declaresState(domain, state);
    const initial: Float64Array<ArrayBufferLike> = softBodyRestBuffer(
      domain,
      declaredState ? state : null,
    );
    const anchoredMass: Float64Array<ArrayBuffer> = new Float64Array(count);
    const declared: IAutoMovieSoftCompliance | null = lattice?.solver.compliance ?? null;
    const valence: Int32Array<ArrayBuffer> | null =
      lattice === null || declared !== null ? null : new Int32Array(count);
    const restLength: Float64Array<ArrayBuffer> | null = lattice === null
      ? null
      : new Float64Array(count * AutoMovieEngineSoftBodyNeighbours.length);

    for (let particle: number = 0; particle < count; ++particle)
      anchoredMass[particle] = 1 / domain.mass[particle];
    for (const anchor of domain.anchors) anchoredMass[anchor.particle] = 0;

    if (restLength !== null)
      for (let row: number = 0; row < rows; ++row)
        for (let column: number = 0; column < columns; ++column) {
          const particle: number = row * columns + column;
          for (
            let at: number = 0;
            at < AutoMovieEngineSoftBodyNeighbours.length;
            ++at
          ) {
            const other: number = softBodyNeighbourOf(
              columns,
              rows,
              column,
              row,
              at,
            );
            restLength[particle * AutoMovieEngineSoftBodyNeighbours.length + at] =
              other < 0 ? -1 : softBodyParticleDistance(domain.rest, particle, other);
            if (other >= 0 && valence !== null) ++valence[particle];
          }
        }

    // The compliant solve (XPBD) when the domain declares compliance, with one
    // multiplier per particle and neighbour slot, reset at every step; the
    // plain weighted sweeps otherwise, unchanged.
    const compliance: readonly number[] | null =
      indexed !== null
        ? [indexed.solver.stretchCompliance]
        : declared === null
          ? null
          : [declared.structural, declared.shear, declared.bend];

    // A sheet's dihedral bends replace its second-neighbour distance bend, as
    // Jolt's dihedral bend type creates no distance bend edge; marking those
    // slots missing removes them from the sweep and the held loads alike.
    const dihedral: number | null = indexed !== null
      ? (indexed.solver.dihedralCompliance ?? null)
      : columns > 1 && rows > 1
        ? (declared?.dihedral ?? null)
        : null;
    const bends: Int32Array<ArrayBuffer> | null =
      dihedral === null
        ? null
        : (topology?.bends ?? softBodyDihedralBends(columns, rows));
    const restAngle: Float64Array<ArrayBuffer> = new Float64Array(
      bends === null ? 0 : bends.length / 4,
    );
    for (let at: number = 0; at < restAngle.length; ++at)
      restAngle[at] = prepareSoftBodyDihedralAngle(
        bends![at * 4],
        bends![at * 4 + 1],
        bends![at * 4 + 2],
        bends![at * 4 + 3],
      )(domain.rest);
    if (bends !== null && restLength !== null)
      for (let particle: number = 0; particle < count; ++particle)
        for (
          let at: number = 0;
          at < AutoMovieEngineSoftBodyNeighbours.length;
          ++at
        )
          if (AutoMovieEngineSoftBodyNeighbours[at][2] === 2)
            restLength[particle * AutoMovieEngineSoftBodyNeighbours.length + at] =
              -1;

    const tethers: IAutoMovieSoftTethers | null = lattice?.tethers ?? null;
    const tether:
      | ((
          inverseMass: Float64Array<ArrayBufferLike>,
        ) => ISoftBodyTetherState)
      | null = tethers === null
        ? null
        : prepareSoftBodyTethers(lattice!, tethers);
    function buildTethers(mass: Float64Array<ArrayBufferLike>): ISoftBodyTethered {
      const { root, length } = tether!(mass);
      return { root, project: prepareProjectSoftBodyTethers(root, length) };
    }
    const fixedTethers: ISoftBodyTethered | null =
      tether !== null &&
      domain.anchors.every(
        (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding === undefined,
      )
        ? buildTethers(anchoredMass)
        : null;

    // The skin binds to the actor's bones at step 0 and follows them at every
    // later step's boundary.
    const skin: IAutoMovieSoftSkin | null = lattice?.skin ?? null;
    const skinSlot: Int32Array<ArrayBuffer> | null =
      skin === null ? null : new Int32Array(count).fill(-1);
    if (skin !== null)
      for (const [index, entry] of skin.particles.entries())
        skinSlot![entry.particle] = index;
    let skinned: ISoftBodySkinned | null = null;
    if (skin !== null) {
      const projection = prepareProjectSoftBodySkin(skin);
      skinned = {
        offsets: prepareSoftBodySkinOffsets(domain.rest, skin),
        targets: prepareSoftBodySkinTargets(
          columns,
          rows,
          skin,
          skinSlot!,
          projection.normalSlots,
        ),
        projection: projection.open,
      };
    }
    const contact: IAutoMovieSoftContact | null = domain.contact ?? null;
    const friction: number = contact?.friction ?? 0;
    const applyFriction: (
      moment: Omit<IAutoMovieApplySoftBodyFriction.IProps, "friction">,
    ) => void = prepareApplySoftBodyFriction(friction);
    const openSelfContact: ReturnType<typeof prepareSelfContact> =
      prepareSelfContact();
    function prepareSelfContact():
      | ReturnType<typeof prepareIndexedClothSelfContact>
      | (() => ReturnType<typeof prepareProjectSoftCordSelfContact>)
      | null {
      if (contact === null || !domain.selfCollision) return null;
      if (topology !== null)
        return prepareIndexedClothSelfContact({
          count,
          triangles: topology.triangles,
          edges: topology.edges.map(({ vertices }) => vertices),
          thickness: contact.thickness,
          friction,
        });
      if (columns === 1 || rows === 1) {
        const project: ReturnType<typeof prepareProjectSoftCordSelfContact> =
          prepareProjectSoftCordSelfContact({
            count,
            radius: contact.thickness,
            friction,
          });
        return () => project;
      }
      return prepareSoftClothSelfContact({
        columns,
        rows,
        thickness: contact.thickness,
        friction,
      });
    }
    const projectContacts: ReturnType<typeof prepareSoftBodyContactProjection> =
      prepareSoftBodyContactProjection(domain.colliders);
    const fixedContacts: SoftBodyContactProjection | undefined =
      !hasExternalCapsules && domain.colliders.every((collider) => collider.kind !== "body-capsule")
        ? projectContacts(null)
        : undefined;
    const sweepBends:
      | ((
          predicted: Float64Array<ArrayBufferLike>,
          inverseMass: Float64Array<ArrayBufferLike>,
          lambda: Float64Array<ArrayBufferLike>,
        ) => void)
      | null =
      bends === null
        ? null
        : prepareSolveSoftBodyDihedralSweep(bends, restAngle, dihedral!, dt);
    const edges: ISoftBodyEdge[][] = topology === null
      ? softBodyEdges(columns, rows, restLength!)
      : indexedSoftBodyEdges(count, topology.edges);
    const compliant: ISoftBodyCompliant | null =
      compliance === null
        ? null
        : {
            sweep: prepareCompliantSweep(edges, compliance, dt),
            loads: prepareHeldLoads(edges, dt, bends ?? []),
          };
    const gatherCorrections: ReturnType<typeof prepareGatherSoftBodyCorrections> | null =
      compliant === null
        ? prepareGatherSoftBodyCorrections({
            columns,
            rows,
            valence: valence!,
            restLength: restLength!,
            stiffness: [
              lattice!.solver.stiffness.structural,
              lattice!.solver.stiffness.shear,
              lattice!.solver.stiffness.bend,
            ],
          })
        : null;

    // A moving anchor a boundary releases regains its mass and leaves with
    // the velocity its target last moved at, so a dropped corner keeps the
    // hand's motion instead of starting from rest.
    const moving: number[] = domain.anchors
      .filter(
        (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
      )
      .map((anchor: IAutoMovieSoftAnchor): number => anchor.particle);
    const movingMass = moving.map((particle) => ({
      particle,
      inverseMass: 1 / domain.mass[particle],
    }));

    const gravity: IAutoMovieVector3 = domain.solver.gravity;
    const draught: IAutoMovieVector3 = windAxis(domain);
    const windAcceleration: (t: number) => number =
      prepareWindAcceleration(domain);
    // The structural edges, the first four neighbour slots; strain is a
    // statement about stretch, and a diagonal or a second neighbour bending is
    // not stretch.
    const structural: ISoftBodyEdge[][] = topology !== null
      ? edges
      : edges.map((around: ISoftBodyEdge[]): ISoftBodyEdge[] =>
          around.filter(
            (edge: ISoftBodyEdge): boolean => edge.at < 4 && edge.rest > 0,
          ),
        );

    return (first: IAutoMovieSoftBodyBoundarySample | null): ISoftBodyIntegrator => {
      if (!declaredState) throw undeclaredState(domain, state);
      if (skinned !== null && first === null)
      throw new Error(
        `soft body "${domain.id}" needs resolved moving boundaries for its skin`,
      );

      const projectSelfContact:
        | ReturnType<typeof prepareProjectSoftCordSelfContact>
        | ReturnType<typeof prepareProjectSoftClothSelfContact>
        | undefined = openSelfContact?.();
      const position: Float64Array<ArrayBuffer> = Float64Array.from(initial);
      if (first !== null) applyResolvedAnchors(position, first.anchors);
      const velocity: Float64Array<ArrayBuffer> = new Float64Array(count * 3);
      const predicted: Float64Array<ArrayBuffer> = new Float64Array(count * 3);
      const inverseMass: Float64Array<ArrayBuffer> = Float64Array.from(
        anchoredMass,
      );
      const applyAerodynamics: ReturnType<
      ReturnType<typeof prepareSoftBodyAerodynamics>
    > | undefined = prepareAerodynamics?.();
      const applyPressure:
      | ReturnType<ReturnType<typeof prepareSoftBodyPressure>>
      | undefined = preparePressure?.();
      const lambda: Float64Array<ArrayBuffer> = new Float64Array(
        compliant === null ? 0 : (topology?.edges.length ?? restLength!.length),
      );
      const bendLambda: Float64Array<ArrayBuffer> = new Float64Array(
        restAngle.length,
      );
      const tetherLambda: Float64Array<ArrayBuffer> = new Float64Array(
        tether === null ? 0 : count,
      );
      const carried: Float64Array<ArrayBuffer> = new Float64Array(count * 3);
      const free: Uint8Array<ArrayBuffer> = new Uint8Array(count);
      const boundaryAnchors = first === null
        ? null
        : new Array<IAutoMovieSoftBodyResolvedAnchor | undefined>(count);
      const boundaryReleased = first === null ? null : new Uint8Array(count);
      const skinTargets:
      | ((bones: IAutoMovieResolvedBones) => ISoftBodySkinTargets)
      | null =
      skinned === null
        ? null
        : skinned.targets(skinned.offsets(bonesByIndex(first!.bones!)));
      const skinProjection: ISoftBodySkinProjection | undefined =
      skinned?.projection();
      const external: Set<number> = new Set();
      if (authored !== undefined && first !== null)
      for (const { particle } of first.anchors)
        if (!authored.has(particle)) {
          inverseMass[particle] = 0;
          external.add(particle);
        }
      let ticks: number = 0;
      let contacts: number = 0;
      let tethered: ISoftBodyTethered | null = external.size === 0
        ? fixedTethers
        : null;
      // One checkpoint is reused while saves continue; `saved` says whether it
      // holds the step before the latest advance.
      let checkpoint: ISoftBodyCheckpoint | undefined;
      let saved: boolean = false;

      function advance(
      boundary: IAutoMovieSoftBodyBoundarySample | null,
      observer: IAutoMovieSoftBodyObserver | null,
      keepPrevious: boolean,
    ): void {
      // A fixed-step checkpoint holds the integration state, as in MuJoCo's
      // mj_getState/mj_setState (da8449a12f4c, src/engine/engine_support.c).
        if (!keepPrevious) checkpoint = undefined;
        else if (checkpoint === undefined)
          checkpoint = {
            position: position.slice(),
            velocity: velocity.slice(),
            carried: carried.slice(),
            inverseMass: inverseMass.slice(),
            free: free.slice(),
            external: Array.from(external),
            contacts,
            tethered,
          };
        else {
          checkpoint.position.set(position);
          checkpoint.velocity.set(velocity);
          checkpoint.carried.set(carried);
          checkpoint.inverseMass.set(inverseMass);
          checkpoint.free.set(free);
          checkpoint.external.length = 0;
          for (const particle of external) checkpoint.external.push(particle);
          checkpoint.contacts = contacts;
          checkpoint.tethered = tethered;
        }
        saved = keepPrevious;
        const index: number = ticks;
      // The step's moving anchors by particle, the first where one repeats.
        const anchors = boundary === null ? null : boundaryAnchors!;
        let changed: boolean = false;
        if (boundary !== null && anchors !== null) {
          anchors.fill(undefined);
          for (const anchor of boundary.anchors) {
            if (anchors[anchor.particle] === undefined)
            anchors[anchor.particle] = anchor;
            const base: number = anchor.particle * 3;
            carried[base] = (anchor.position.x - position[base]) / dt;
            carried[base + 1] = (anchor.position.y - position[base + 1]) / dt;
            carried[base + 2] = (anchor.position.z - position[base + 2]) / dt;
          }
          applyResolvedAnchors(position, boundary.anchors);
          const released = boundaryReleased!;
          released.fill(0);
          for (const particle of boundary.released ?? []) released[particle] = 1;
          for (const { particle, inverseMass: unheldMass } of movingMass) {
            const now: number = released[particle];
            if (now === 1 && free[particle] === 0)
            for (let axis: number = 0; axis < 3; ++axis)
              velocity[particle * 3 + axis] = carried[particle * 3 + axis];
            changed = changed || now !== free[particle];
            free[particle] = now;
            inverseMass[particle] = now === 1 ? unheldMass : 0;
          }
          if (authored !== undefined) {
            for (const particle of external)
            if (anchors[particle] === undefined) {
              const base: number = particle * 3;
              velocity[base] = carried[base];
              velocity[base + 1] = carried[base + 1];
              velocity[base + 2] = carried[base + 2];
              inverseMass[particle] = anchoredMass[particle];
              external.delete(particle);
              changed = true;
            }
            for (const { particle } of boundary.anchors)
            if (!authored.has(particle) && !external.has(particle)) {
              inverseMass[particle] = 0;
              external.add(particle);
              changed = true;
            }
          }
        }
      // The tethers are built again when a moving anchor is held or released.
        if (tether !== null && (tethered === null || changed))
        tethered = buildTethers(inverseMass);
        const posed: ISoftBodySkinTargets | null =
        skinTargets === null
          ? null
          : skinTargets(bonesByIndex(boundary!.bones!));
        const gust: number = windAcceleration(index * dt);
        const impulseX = (gravity.x + draught.x * gust) * dt;
        const impulseY = (gravity.y + draught.y * gust) * dt;
        const impulseZ = (gravity.z + draught.z * gust) * dt;
        contacts = 0;
        applyAerodynamics?.(
          index * dt,
          position,
          velocity,
          inverseMass,
          anchors,
          carried,
        );
        applyPressure?.(position, inverseMass, velocity);

        for (let particle: number = 0; particle < count; ++particle) {
          const base: number = particle * 3;
          if (inverseMass[particle] === 0) {
            const anchor: IAutoMovieSoftBodyResolvedAnchor | undefined =
            anchors?.[particle];
            predicted[base] = anchor?.position.x ?? position[base];
            predicted[base + 1] = anchor?.position.y ?? position[base + 1];
            predicted[base + 2] = anchor?.position.z ?? position[base + 2];
            continue;
          }
          velocity[base] = (velocity[base] + impulseX) / damping;
          velocity[base + 1] = (velocity[base + 1] + impulseY) / damping;
          velocity[base + 2] = (velocity[base + 2] + impulseZ) / damping;
          predicted[base] = position[base] + velocity[base] * dt;
          predicted[base + 1] = position[base + 1] + velocity[base + 1] * dt;
          predicted[base + 2] = position[base + 2] + velocity[base + 2] * dt;
        // A diverging prediction overflows binary64 here, before the constraint
        // sweeps would difference two infinities into an unreadable state.
          if (
          Math.abs(predicted[base]) === Infinity ||
          Math.abs(predicted[base + 1]) === Infinity ||
          Math.abs(predicted[base + 2]) === Infinity
        )
          throw new Error(
            `soft body "${domain.id}" overflowed binary64 at step ${index + 1}`,
          );
        }

        lambda.fill(0);
        bendLambda.fill(0);
        tetherLambda.fill(0);
        if (posed?.normal !== undefined)
          skinProjection?.placeBackStops(inverseMass, posed.target, posed.normal);
        for (let sweep: number = 0; sweep < domain.solver.iterations; ++sweep) {
          if (sweepBends !== null) sweepBends(predicted, inverseMass, bendLambda);
          if (compliant !== null)
          compliant.sweep({ predicted, inverseMass, lambda });
          else {
            const correction: Float64Array<ArrayBufferLike> = gatherCorrections!(
              {
                predicted,
                inverseMass,
              },
            );
            for (let value: number = 0; value < predicted.length; ++value)
            predicted[value] += correction[value];
          }
          if (tethered !== null)
          tethered.project(predicted, inverseMass, tetherLambda);
          projectSelfContact?.({ position, predicted, inverseMass });
          skinProjection?.project(predicted, inverseMass, posed!.target);
        }

        const capsules: readonly IAutoMovieSoftBodyResolvedCapsule[] | null =
        boundary?.capsules ?? null;
        const hasCapsules: boolean = capsules !== null && capsules.length > 0;
        const spatial: Map<string, IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse> | null =
        hasCapsules && observer?.capsuleSpatialImpulses !== undefined
          ? new Map()
          : null;
        const reaction: Map<string, IAutoMovieSoftBodyObserver.ICapsuleImpulse> | null =
        hasCapsules && spatial === null && observer?.capsuleImpulses !== undefined
          ? new Map()
          : null;
      // PBD reconstructs velocity from displacement over the step (Müller
      // et al. 2007, Algorithm 1). Each capsule receives the opposite momentum
      // change of its projection, before particle friction.
        const resolve: SoftBodyContactProjection = fixedContacts ?? projectContacts(
        capsules,
        reaction === null
          ? undefined
          : (id, particle, dx, dy, dz): void => {
              const mass: number = domain.mass[particle];
              let entry: IAutoMovieSoftBodyObserver.ICapsuleImpulse | undefined =
                reaction.get(id);
              if (entry === undefined) {
                entry = { id, impulse: { x: 0, y: 0, z: 0 } };
                reaction.set(id, entry);
              }
              entry.impulse.x -= mass * (dx / dt);
              entry.impulse.y -= mass * (dy / dt);
              entry.impulse.z -= mass * (dz / dt);
            },
        spatial === null
          ? undefined
          : (id, particle, dx, dy, dz, rx, ry, rz): void => {
              const mass: number = domain.mass[particle];
              const impulse: IAutoMovieVector3 = {
                x: -mass * (dx / dt),
                y: -mass * (dy / dt),
                z: -mass * (dz / dt),
              };
              const moment: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
                { x: rx, y: ry, z: rz },
                impulse,
              );
              let entry: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined =
                spatial.get(id);
              if (entry === undefined) {
                entry = { id, impulse, angularImpulse: moment };
                spatial.set(id, entry);
              } else {
                entry.impulse.x += impulse.x;
                entry.impulse.y += impulse.y;
                entry.impulse.z += impulse.z;
                entry.angularImpulse.x += moment.x;
                entry.angularImpulse.y += moment.y;
                entry.angularImpulse.z += moment.z;
              }
            },
      );
        for (let particle: number = 0; particle < count; ++particle) {
          if (inverseMass[particle] === 0) continue;
          const slot: number = skinSlot?.[particle] ?? -1;
          const before: readonly [number, number, number] | null =
          friction > 0 || slot >= 0
            ? [
                predicted[particle * 3],
                predicted[particle * 3 + 1],
                predicted[particle * 3 + 2],
              ]
            : null;
          contacts = resolve(predicted, particle, contacts);
          if (before === null) continue;
          if (friction > 0)
          applyFriction({ particle, position, predicted, before });
        // A collider push can carry a skinned particle back into its back stop,
        // so a particle a collider moved takes its skin once more and the back
        // stop holds at the end of the step. A particle no collider moved
        // already satisfies its skin from the last sweep.
          if (
          slot >= 0 &&
          (predicted[particle * 3] !== before[0] ||
            predicted[particle * 3 + 1] !== before[1] ||
            predicted[particle * 3 + 2] !== before[2])
        )
          skinProjection!.particles[slot]!.project(predicted, posed!.target);
        }

        for (let particle: number = 0; particle < count; ++particle) {
          const base: number = particle * 3;
          const held: boolean = inverseMass[particle] === 0;
          for (let axis: number = 0; axis < 3; ++axis) {
            const coordinate: number = base + axis;
            const next: number = predicted[coordinate];
            const rate: number = held ? 0 : (next - position[coordinate]) / dt;
          // A diverging solve overflows binary64, and that state cannot seed the
          // next tick.
            if (Math.abs(next) === Infinity || Math.abs(rate) === Infinity)
            throw new Error(
              `soft body "${domain.id}" overflowed binary64 at step ${index + 1}`,
            );
            velocity[coordinate] = rate;
            position[coordinate] = next;
          }
        }

        ++ticks;
        observer?.step(
        ticks,
        position,
        velocity,
        compliant === null
          ? EMPTY
          : compliant.loads({
              position,
              inverseMass,
              lambda,
              tethers:
                tethered === null
                  ? null
                  : { root: tethered.root, lambda: tetherLambda },
              bendLambda,
            }),
      );
        if (observer?.capsuleSpatialImpulses !== undefined) {
          const impulses: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] =
          spatial === null ? [] : Array.from(spatial.values());
          observer.capsuleImpulses?.(ticks, impulses);
          observer.capsuleSpatialImpulses(ticks, impulses);
        } else
        observer?.capsuleImpulses?.(
          ticks,
          reaction === null ? [] : Array.from(reaction.values()),
        );
      }

      function read(): IAutoMovieSoftBodyState {
        let maxSpeed: number = 0;
        for (let particle: number = 0; particle < count; ++particle) {
          const base: number = particle * 3;
          const speed: number = Math.sqrt(
        velocity[base] * velocity[base] +
          velocity[base + 1] * velocity[base + 1] +
          velocity[base + 2] * velocity[base + 2],
      );
          if (speed > maxSpeed) maxSpeed = speed;
        }

        let maxStrain: number = 0;
        for (const [particle, around] of structural.entries())
      for (const { other, rest } of around) {
        const strain: number =
          Math.abs(softBodyParticleDistance(position, particle, other) - rest) /
          rest;
        if (strain > maxStrain) maxStrain = strain;
      }

        return {
          domain: domain.id,
          state,
          step: ticks,
          time: ticks * dt,
          positions: Array.from(position),
          velocities: Array.from(velocity),
          maxSpeed,
          maxStrain,
          contacts,
        };
      }

      return {
      get step(): number {
        return ticks;
      },
      advance,
      read,
      rewind: (): void => {
        if (!saved)
          throw new Error(`soft body "${domain.id}" has no previous step saved`);
        const previous: ISoftBodyCheckpoint = checkpoint!;
        position.set(previous.position);
        velocity.set(previous.velocity);
        carried.set(previous.carried);
        inverseMass.set(previous.inverseMass);
        free.set(previous.free);
        external.clear();
        for (const particle of previous.external) external.add(particle);
        contacts = previous.contacts;
        tethered = previous.tethered;
        saved = false;
        --ticks;
      },
    };
    };
  }
  /* Admit an absolute fixed step before starting its solve. */
  function validateSoftBodyStep(
    domain: ISoftDomain,
    step: number,
  ): void {
    const ticks: number = Math.floor(step);
    if (ticks < 0 || ticks !== step)
      throw new Error(
        `soft body "${domain.id}" cannot be seeked to step ${step}: an absolute step must be a non-negative integer`,
      );
    if (ticks > domain.solver.maxSteps)
      throw new Error(
        `soft body "${domain.id}" cannot be seeked to step ${step}: the declared budget stops at ${domain.solver.maxSteps}`,
      );
  }

  /* Validate a resolved sample of the prepared domain's boundary. */
  function prepareSoftBodyBoundaryValidation(
    domain: ISoftDomain,
    authored: ReadonlySet<number> | undefined,
    externalCapsules: readonly string[] = [],
  ): (boundary: IAutoMovieSoftBodyBoundarySample, index: number) => void {
    const count: number = softBodyParticleCount(domain);
    const movingAnchorParticles: number[] = domain.anchors
      .filter(
        (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
      )
      .map((anchor: IAutoMovieSoftAnchor): number => anchor.particle);
    const bodyCapsuleIds: string[] = domain.colliders
      .flatMap(
        (
          collider: IAutoMovieSoftCollider,
        ): IAutoMovieSoftColliderBodyCapsule[] =>
          collider.kind === "body-capsule" ? [collider] : [],
      )
      .map(
        (collider: IAutoMovieSoftColliderBodyCapsule): string => collider.id,
      );
    const skinBones: AutoMovieHumanoidBone[] = weightedBones(
      "lattice" in domain ? (domain.skin?.particles ?? []) : [],
    );
    const resolvedCapsules: ReadonlySet<string> = new Set([
      ...bodyCapsuleIds,
      ...externalCapsules,
    ]);
    const capsuleRequirement: string =
      externalCapsules.length === 0
        ? "authored body capsule"
        : "registered capsule";
    const unknownCapsule: string =
      externalCapsules.length === 0
        ? "an authored body capsule"
        : "a registered capsule";
    const skinBoneIndexes: number[] = skinBones.map(
      (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
    );
    const movingAnchor: Set<number> = new Set(movingAnchorParticles);
    return (
      boundary: IAutoMovieSoftBodyBoundarySample,
      index: number,
    ): void => {
      if (boundary.step !== index)
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] must name absolute step ${index}`,
          );
      const named: Set<number> = new Set();
      for (const anchor of boundary.anchors) {
        if (
            !Number.isInteger(anchor.particle) ||
            anchor.particle < 0 ||
            anchor.particle >= count
          )
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] has an invalid anchor particle`,
            );
        if (
            !movingAnchor.has(anchor.particle) &&
            (authored === undefined || authored.has(anchor.particle))
          )
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] particle ${anchor.particle} is not an authored moving anchor`,
            );
        if (named.has(anchor.particle))
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] repeats anchor particle ${anchor.particle}`,
            );
        named.add(anchor.particle);
      }
      for (const particle of boundary.released ?? []) {
        if (!movingAnchor.has(particle))
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] releases particle ${particle}, which is not an authored moving anchor`,
            );
        if (named.has(particle))
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] both holds and releases particle ${particle}`,
            );
        named.add(particle);
      }
      for (const particle of movingAnchorParticles)
          if (!named.has(particle))
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] is missing authored moving anchor particle ${particle}`,
            );
      const capsuleIds = new Set<string>();
      for (const capsule of boundary.capsules) {
        if (capsuleIds.has(capsule.id))
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] repeats capsule "${capsule.id}"`,
            );
        capsuleIds.add(capsule.id);
        if (!resolvedCapsules.has(capsule.id))
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] capsule "${capsule.id}" is not ${unknownCapsule}`,
            );
        if (capsule.radius <= 0)
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] capsule radius must be positive`,
            );
      }
      for (const id of resolvedCapsules)
          if (!capsuleIds.has(id))
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] is missing ${capsuleRequirement} "${id}"`,
            );
      if (skinBones.length === 0) return;
      const bones: readonly IAutoMovieResolvedBone[] = boundary.bones ?? [];
        // Whether the boundary has carried each bone, by bone index.
      const posed: Uint8Array<ArrayBuffer> = new Uint8Array(
        AutoMovieEngineBoneNames.length,
      );
      for (const bone of bones) {
        const place: number = AutoMovieEngineBoneIndex[bone.bone];
        if (posed[place] === 1)
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] repeats skin bone "${bone.bone}"`,
            );
        posed[place] = 1;
      }
      for (const [at, bone] of skinBones.entries())
          if (posed[skinBoneIndexes[at]!] !== 1)
            throw new Error(
              `soft body "${domain.id}" moving boundary[${index}] is missing skin bone "${bone}"`,
            );
    };
  }
}

/*
 * Choose the fixed mirror-pair accumulator slot for one canonical offset.
 */
function foldSlot(
  neighbour: readonly [column: number, row: number, family: 0 | 2 | 1],
): number {
  if (neighbour[2] === 1) return neighbour[1] < 0 ? 2 : 3;
  const axis: number = neighbour[0] === 0 ? 1 : 0;
  return neighbour[2] === 0 ? axis : 4 + axis;
}

/*
 * One lattice edge of a particle.
 */
/* A run of the shared fixed-step integrator. */
interface ISoftBodyIntegrator {
  readonly step: number;
  read(): IAutoMovieSoftBodyState;
  advance(
    boundary: IAutoMovieSoftBodyBoundarySample | null,
    observer: IAutoMovieSoftBodyObserver | null,
    keepPrevious: boolean,
  ): void;
  rewind(): void;
}

/* The mutable integration state before a step. The sweep's scratch resets. */
interface ISoftBodyCheckpoint {
  position: Float64Array<ArrayBuffer>;
  velocity: Float64Array<ArrayBuffer>;
  carried: Float64Array<ArrayBuffer>;
  inverseMass: Float64Array<ArrayBuffer>;
  free: Uint8Array<ArrayBuffer>;
  external: number[];
  contacts: number;
  tethered: ISoftBodyTethered | null;
}

interface ISoftBodyEdge {
  /*
   * Its place among `AutoMovieEngineSoftBodyNeighbours`.
   */
  at: number;

  /*
   * Its place among the lattice's rest lengths and multipliers.
   */
  slot: number;

  /*
   * The particle at its other end.
   */
  other: number;

  /*
   * Its rest length, metres.
   */
  rest: number;

  /*
   * Its family: structural, shear or bending.
   */
  family: 0 | 1 | 2;
}

/*
 * Each particle's lattice edges in neighbour order, a missing one left out.
 */
function softBodyEdges(
  columns: number,
  rows: number,
  restLength: ArrayLike<number>,
): ISoftBodyEdge[][] {
  const out: ISoftBodyEdge[][] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const particle: number = row * columns + column;
      out.push(
        AutoMovieEngineSoftBodyNeighbours.flatMap(
          (neighbour, at: number): ISoftBodyEdge[] => {
            const slot: number =
              particle * AutoMovieEngineSoftBodyNeighbours.length + at;
            const rest: number = restLength[slot]!;
            return rest < 0
              ? []
              : [
                  {
                    at,
                    slot,
                    other: AutoMovieEngineSoftBody.softBodyNeighbourOf(
                      columns,
                      rows,
                      column,
                      row,
                      at,
                    ),
                    rest,
                    family: neighbour[2],
                  },
                ];
          },
        ),
      );
    }
  return out;
}

/** Bind each indexed stretch edge to one multiplier at its lower particle. */
function indexedSoftBodyEdges(
  count: number,
  edges: readonly ISoftClothEdge[],
): ISoftBodyEdge[][] {
  const out: ISoftBodyEdge[][] = Array.from(
    { length: count },
    (): ISoftBodyEdge[] => [],
  );
  for (const [slot, { vertices, length }] of edges.entries()) {
    const [a, b]: [number, number] = vertices;
    out[a]!.push({ at: 0, slot, other: b, rest: length, family: 0 });
  }
  return out;
}

/*
 * One dihedral bend whose held particles' loads are read.
 */
interface IHeldBend {
  vertices: readonly number[];
  gradient: (values: ArrayLike<number>) => readonly number[] | null;
}

/*
 * One constraint's force on a held particle, newtons, world frame.
 */
interface IHeldPull {
  particle: number;
  x: number;
  y: number;
  z: number;
}

/*
 * A skinned domain's bind, skinned positions and projections.
 */
interface ISoftBodySkinned {
  offsets: (bind: IAutoMovieResolvedBones) => number[];
  targets: (
    offsets: readonly number[],
  ) => (bones: IAutoMovieResolvedBones) => ISoftBodySkinTargets;
  projection: () => ISoftBodySkinProjection;
}

/*
 * A compliant domain's sweep and the loads read from its multipliers.
 */
interface ISoftBodyCompliant {
  sweep: (
    moment: Pick<
      IAutoMovieSolveSoftBodyCompliantSweep.IProps,
      "predicted" | "inverseMass" | "lambda"
    >,
  ) => void;
  loads: (
    moment: AutoMovieEngineSoftBody.ISoftBodyHeldLoadsMoment,
  ) => readonly (IAutoMovieVector3 | undefined)[];
}

/*
 * The tethers of the particles a step holds.
 */
interface ISoftBodyTethered {
  root: Int32Array<ArrayBufferLike>;
  project: (
    predicted: Float64Array<ArrayBufferLike>,
    inverseMass: Float64Array<ArrayBufferLike>,
    lambda: Float64Array<ArrayBufferLike>,
  ) => void;
}

/** Beyond this index, binary64 loses quarter-cell steps. */
const CORD_GRID_CELL_LIMIT: number = 2 ** 51;

/** Choose a fixed origin when the cord can reach the grid's precision limit. */
function cordGridOrigin(at: number, width: number, segments: number): number {
  // Every frozen link spans at most one cell. Allow room for a live query
  // just outside the frozen range after earlier projections move its ends.
  return Math.abs(at / width) + segments + 4 < CORD_GRID_CELL_LIMIT ? 0 : at;
}

/** A segment's midpoint cell along one axis in the pass's fixed grid. */
function cellIndex(
  predicted: Float64Array<ArrayBufferLike>,
  cell: number,
  s: number,
  axis: number,
  origin: number,
): number {
  const at: number = s * 3 + axis;
  const start: number = predicted[at]! - origin;
  const end: number = predicted[at + 3]! - origin;
  const sum: number = start + end;
  // Halve before adding if the sum overflows. A live endpoint that has moved
  // too far to subtract the origin first uses the world midpoint instead.
  const midpoint: number =
    Math.abs(sum) <= Number.MAX_VALUE
      ? sum / 2
      : Math.abs(start) <= Number.MAX_VALUE && Math.abs(end) <= Number.MAX_VALUE
        ? start / 2 + end / 2
        : predicted[at]! / 2 + predicted[at + 3]! / 2 - origin;
  return Math.floor(midpoint / cell);
}

/** Enumerate the nearby cells of a live source along one axis. */
function cordCellNeighbours(centre: number, cells: number[]): void {
  const magnitude: number = Math.abs(centre);
  if (magnitude < CORD_GRID_CELL_LIMIT - 2) {
    cells.length = 3;
    cells[0] = centre - 1;
    cells[1] = centre;
    cells[2] = centre + 1;
    return;
  }
  cells.length = 0;
  // Frozen cells are below the limit. At the fringe, allow two extra cells
  // for rounded midpoint and quotient arithmetic before excluding the axis.
  if (magnitude <= CORD_GRID_CELL_LIMIT + 3)
    for (let offset: number = -3; offset <= 3; ++offset)
      cells.push(centre + offset);
}

/** Append the eligible suffix of one bucket for a combined sort. */
function appendCordCandidates(
  bucket: readonly number[],
  minimum: number,
  candidates: number[],
): void {
  for (let i: number = bucket.length - 1; i >= 0; --i) {
    const segment: number = bucket[i]!;
    if (segment < minimum) break;
    candidates.push(segment);
  }
}

/*
 * The buffers one pair's projection reads and writes.
 */
interface IPair {
  position: Float64Array<ArrayBufferLike>;
  predicted: Float64Array<ArrayBufferLike>;
  inverseMass: Float64Array<ArrayBufferLike>;
}

/*
 * Prepare the point of a buffer at a share along the segment that starts at a
 * particle, one coordinate.
 */
function preparePoint(
  first: number,
  share: number,
): (buffer: Float64Array<ArrayBufferLike>, axis: number) => number {
  const rest: number = 1 - share;
  return (buffer: Float64Array<ArrayBufferLike>, axis: number): number =>
    buffer[first * 3 + axis] * rest + buffer[(first + 1) * 3 + axis] * share;
}

/*
 * Prepare the projection of one pair of segments apart, with friction between
 * them; it returns whether they were in contact.
 */
function prepareSeparate(
  reach: number,
  friction: number,
): (moment: IPair, a: number, b: number) => boolean {
  return (moment: IPair, a: number, b: number): boolean => {
    const { predicted, position, inverseMass }: typeof moment = moment;
    const [s, t]: [number, number] = closest(predicted, a, b);
    const pointA: (
      buffer: Float64Array<ArrayBufferLike>,
      axis: number,
    ) => number = preparePoint(a, s);
    const pointB: (
      buffer: Float64Array<ArrayBufferLike>,
      axis: number,
    ) => number = preparePoint(b, t);
    const dx: number = pointA(predicted, 0) - pointB(predicted, 0);
    const dy: number = pointA(predicted, 1) - pointB(predicted, 1);
    const dz: number = pointA(predicted, 2) - pointB(predicted, 2);
    const length: number = Math.hypot(dx, dy, dz);
    if (length >= reach || length === 0) return false;
    const n: number[] = [dx / length, dy / length, dz / length];

    // The four particles with their gradient weights along n.
    const ids: readonly number[] = [a, a + 1, b, b + 1];
    const weights: readonly number[] = [1 - s, s, -(1 - t), -t];
    const denominator: number = ids.reduce(
      (sum: number, id: number, i: number): number =>
        sum + inverseMass[id] * weights[i]! * weights[i]!,
      0,
    );
    if (denominator === 0) return true;
    const depth: number = reach - length;
    const normal: number = depth / denominator;
    for (const [i, id] of ids.entries())
      for (let axis: number = 0; axis < 3; ++axis)
        predicted[id * 3 + axis] +=
          inverseMass[id] * weights[i]! * normal * n[axis]!;

    // Coulomb friction on the closest points' relative tangential travel.
    const travel: number[] = [0, 1, 2].map(
      (axis: number): number =>
        pointA(predicted, axis) -
        pointA(position, axis) -
        (pointB(predicted, axis) - pointB(position, axis)),
    );
    const along: number =
      travel[0]! * n[0]! + travel[1]! * n[1]! + travel[2]! * n[2]!;
    const tangent: number[] = travel.map(
      (v: number, axis: number): number => v - along * n[axis]!,
    );
    const slide: number = Math.hypot(tangent[0]!, tangent[1]!, tangent[2]!);
    if (slide === 0) return true;
    const keep: number =
      slide < friction * depth ? 1 : Math.min((friction * depth) / slide, 1);
    for (const [i, id] of ids.entries())
      for (let axis: number = 0; axis < 3; ++axis)
        predicted[id * 3 + axis] -=
          (inverseMass[id] * weights[i]! * keep * tangent[axis]!) / denominator;
    return true;
  };
}

/*
 * The shares along two segments of their closest points, each in [0, 1]
 * (Ericson 2005, section 5.1.9, `ClosestPtSegmentSegment`).
 */
function closest(
  x: Float64Array<ArrayBufferLike>,
  a: number,
  b: number,
): [number, number] {
  // FCL ae86ecde7880 (`closestPtSegmentSegment`, BSD-3-Clause) forms three
  // fixed-size vectors. Read their components from the packed particle buffer.
  const fromA: number = a * 3;
  const fromB: number = b * 3;
  const ax: number = x[fromA + 3] - x[fromA];
  const ay: number = x[fromA + 4] - x[fromA + 1];
  const az: number = x[fromA + 5] - x[fromA + 2];
  const bx: number = x[fromB + 3] - x[fromB];
  const by: number = x[fromB + 4] - x[fromB + 1];
  const bz: number = x[fromB + 5] - x[fromB + 2];
  const rx: number = x[fromA] - x[fromB];
  const ry: number = x[fromA + 1] - x[fromB + 1];
  const rz: number = x[fromA + 2] - x[fromB + 2];
  const aa: number = ax * ax + ay * ay + az * az;
  const ee: number = bx * bx + by * by + bz * bz;
  const f: number = bx * rx + by * ry + bz * rz;
  function clamp(v: number): number {
    return Math.max(0, Math.min(1, v));
  }
  if (aa === 0 && ee === 0) return [0, 0];
  if (aa === 0) return [0, clamp(f / ee)];
  const c: number = ax * rx + ay * ry + az * rz;
  if (ee === 0) return [clamp(-c / aa), 0];
  const bb: number = ax * bx + ay * by + az * bz;
  const denom: number = aa * ee - bb * bb;
  let s: number = denom !== 0 ? clamp((bb * f - c * ee) / denom) : 0;
  let t: number = (bb * s + f) / ee;
  if (t < 0) {
    t = 0;
    s = clamp(-c / aa);
  } else if (t > 1) {
    t = 1;
    s = clamp((bb - c) / aa);
  }
  return [s, t];
}

/*
 * The distance between two particles of a buffer.
 */
function distance(
  x: Float64Array<ArrayBufferLike>,
  i: number,
  k: number,
): number {
  return Math.hypot(
    x[i * 3] - x[k * 3],
    x[i * 3 + 1] - x[k * 3 + 1],
    x[i * 3 + 2] - x[k * 3 + 2],
  );
}

/*
 * Prepare a moving anchor's world target, read from a frame's node or from the
 * bone of its actor.
 */
interface IWearableActor {
  records: readonly (IAutoMovieResolvedBone | undefined)[];
  repeated: readonly boolean[];
}

interface IWearableFrame {
  nodes: readonly (IAutoMovieSoftNodeTransform | undefined)[];
  actors: readonly (IWearableActor | undefined)[];
}

function admitWearablePlace(names: string[], name: string): number {
  const at = names.indexOf(name);
  return at === -1 ? names.push(name) - 1 : at;
}

function prepareWearableAnchor(
  anchor: IAutoMovieSoftAnchor,
  place: number,
): (
  frame: IWearableFrame,
  step: number,
) => IAutoMovieSoftBodyResolvedAnchor {
  const binding: IAutoMovieSoftAnchorBinding = anchor.binding!;
  const { particle } = anchor;
  const resolveLocalPoint: (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 = prepareResolveLocalPoint(binding.offset);
  if (binding.kind === "node")
    return (
      frame: IWearableFrame,
      step: number,
    ): IAutoMovieSoftBodyResolvedAnchor => {
    const node = frame.nodes[place];
    if (node === undefined)
        throw new Error(
          `wearable soft frame[${step}] is missing node "${binding.node}"`,
        );
    return {
      particle,
      position: resolveLocalPoint(node.worldPosition, node.worldRotation),
    };
  };
  const resolvedBone: (
    actor: IWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone = prepareResolvedBone(binding.bone);
  return (
    frame: IWearableFrame,
    step: number,
  ): IAutoMovieSoftBodyResolvedAnchor => {
    const actor = frame.actors[place];
    if (actor === undefined)
      throw new Error(
        `wearable soft frame[${step}] is missing actor "${binding.actor}"`,
      );
    const bone: IAutoMovieResolvedBone = resolvedBone(actor, step);
    return {
      particle,
      position: resolveLocalPoint(bone.worldPosition, bone.worldRotation),
    };
  };
}

/*
 * Prepare a body capsule's world segment, read from a frame's actor.
 */
function prepareWearableCapsule(
  collider: IAutoMovieSoftColliderBodyCapsule,
  place: number,
): (
  frame: IWearableFrame,
  step: number,
) => IAutoMovieSoftBodyResolvedCapsule {
  const from: (
    actor: IWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone = prepareResolvedBone(collider.capsule.from);
  const to: (
    actor: IWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone = prepareResolvedBone(collider.capsule.to);
  return (
    frame: IWearableFrame,
    step: number,
  ): IAutoMovieSoftBodyResolvedCapsule => {
    const actor = frame.actors[place];
    if (actor === undefined)
      throw new Error(
        `wearable soft frame[${step}] is missing capsule actor "${collider.actor}"`,
      );
    return {
      id: collider.id,
      from: { ...from(actor, step).worldPosition },
      to: { ...to(actor, step).worldPosition },
      radius: collider.capsule.radius,
    };
  };
}

/*
 * Prepare the skin actor's resolved frames of the bones the skin weights name.
 */
function prepareSkinPose(
  name: string,
  bones: readonly AutoMovieHumanoidBone[],
  place: number,
): (
  frame: IWearableFrame,
  step: number,
) => IAutoMovieResolvedBone[] {
  const resolved: ((
    actor: IWearableActor,
    step: number,
  ) => IAutoMovieResolvedBone)[] = bones.map(prepareResolvedBone);
  return (
    frame: IWearableFrame,
    step: number,
  ): IAutoMovieResolvedBone[] => {
    const actor = frame.actors[place];
    if (actor === undefined)
      throw new Error(
        `wearable soft frame[${step}] is missing skin actor "${name}"`,
      );
    return resolved.map(
      (
        read: (
          actor: IWearableActor,
          step: number,
        ) => IAutoMovieResolvedBone,
      ): IAutoMovieResolvedBone => read(actor, step),
    );
  };
}

/*
 * Prepare the refusal of a frame that names one subject twice.
 */

function prepareWearableRecords<Record>(
  names: readonly string[],
  label: string,
  identity: (entry: Record) => string,
): (entries: readonly Record[], step: number) => (Record | undefined)[] {
  const places = new Map(names.map((name, index) => [name, index] as const));
  return (entries, step) => {
    const slots = new Array<Record | undefined>(names.length);
    const seen = new Set<string>();
    for (const entry of entries) {
      const id = identity(entry);
      if (seen.has(id))
        throw new Error(
          `wearable soft frame[${step}] ${label} ids must be unique`,
        );
      seen.add(id);
      const place = places.get(id);
      if (place !== undefined) slots[place] = entry;
    }
    return slots;
  };
}

/*
 * The bones the skin weights name, in the order they first appear.
 */
function weightedBones(
  particles: readonly IAutoMovieSoftSkin.IParticle[],
): AutoMovieHumanoidBone[] {
  const bones: AutoMovieHumanoidBone[] = [];
  // Whether each bone has appeared, by bone index.
  const named: Uint8Array<ArrayBuffer> = new Uint8Array(
    AutoMovieEngineBoneNames.length,
  );
  for (const { weights } of particles)
    for (const { bone } of weights) {
      const place: number = AutoMovieEngineBoneIndex[bone];
      if (named[place] === 1) continue;
      named[place] = 1;
      bones.push(bone);
    }
  return bones;
}

/*
 * Prepare a required bone's place and preserve its own refusal at the read.
 */

function prepareResolvedBone(
  name: AutoMovieHumanoidBone,
): (
  actor: IWearableActor,
  step: number,
) => IAutoMovieResolvedBone {
  const place: number = AutoMovieEngineBoneIndex[name];
  return (actor, step): IAutoMovieResolvedBone => {
    if (actor.repeated[place])
      throw new Error(`wearable soft frame[${step}] repeats bone "${name}"`);
    const bone = actor.records[place];
    if (bone === undefined)
      throw new Error(`wearable soft frame[${step}] is missing bone "${name}"`);
    return bone;
  };
}

/*
 * Prepare a local metre offset's world target: it validates a rigid world
 * placement, rotates the offset without scale, and allocates its translated
 * target.
 */

function prepareResolveLocalPoint(
  offset: IAutoMovieVector3,
): (
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  return (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 => {
    assertQuaternion(rotation, "moving subject rotation");
    const rotated: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      offset,
    );
    return {
      x: position.x + rotated.x,
      y: position.y + rotated.y,
      z: position.z + rotated.z,
    };
  };
}

/*
 * Refuse a squared unit-length error above 1e-6 before
 * rotating a moving anchor offset.
 */

function assertQuaternion(value: IAutoMovieQuaternion, label: string): void {
  const squaredLength: number =
    value.x * value.x +
    value.y * value.y +
    value.z * value.z +
    value.w * value.w;
  if (Math.abs(squaredLength - 1) > 1e-6)
    throw new Error(`${label} must be unit length`);
}

/*
 * Admit nonnegative safe subject/budget integers and refuse a slot at or beyond
 * its declared live-subject ceiling.
 */

function assertAdmission(subjectIndex: number, maxSubjects: number): void {
  if (maxSubjects < 0)
    throw new Error(
      "wearable soft max subjects must be a non-negative integer",
    );
  if (subjectIndex < 0)
    throw new Error(
      "wearable soft subject index must be a non-negative integer",
    );
  if (subjectIndex >= maxSubjects)
    throw new Error(
      `wearable soft subject index ${subjectIndex} exceeds the declared ${maxSubjects}-subject budget`,
    );
}

interface ISoftBodySurfaceGeometryLow {
  x: number;
  y: number;
  z: number;
}

interface ISoftBodySurfaceGeometryHigh {
  x: number;
  y: number;
  z: number;
}

/*
 * Whether a point lies strictly inside one collider.
 */
function prepareEmbedded(
  collider: IAutoMovieSoftCollider,
): (point: IAutoMovieVector3) => boolean {
  if (collider.kind === "plane") {
    const { normal, offset } = collider;
    const length: number = magnitude(normal);
    if (length === 0) return () => false;
    return (point) =>
      (normal.x * point.x + normal.y * point.y + normal.z * point.z) /
        length < offset;
  }
  if (collider.kind === "sphere") {
    const { center, radius } = collider;
    return (point) => {
      const dx: number = point.x - center.x;
      const dy: number = point.y - center.y;
      const dz: number = point.z - center.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) < radius;
    };
  }
  // A body capsule is actor-local until the primary pose is evaluated. Treating
  // its bone labels as world coordinates would invent an origin collider and
  // reject an otherwise valid authored rest mesh.
  if (collider.kind === "body-capsule") return () => false;
  const { min, max } = collider;
  return (point) =>
    point.x > min.x && point.x < max.x &&
    point.y > min.y && point.y < max.y &&
    point.z > min.z && point.z < max.z;
}

/*
 * Euclidean length of one authored vector.
 */
function magnitude(vector: IAutoMovieVector3): number {
  return Math.sqrt(
    vector.x * vector.x + vector.y * vector.y + vector.z * vector.z,
  );
}

/*
 * A particle-indexed array whose length must equal the lattice's own.
 */
function length(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  actual: number,
  expected: number,
): void {
  if (actual !== expected)
    out.push(
      "type",
      path,
      `${label} must hold exactly ${expected} values, but held ${actual}`,
      actual,
    );
}

/*
 * Move one particle out of one collider, in place, given its first coordinate's
 * place.
 */
type SoftBodyEscape = (
  predicted: Float64Array<ArrayBufferLike>,
  base: number,
) => void;

type SoftBodyContactProjection = (
  predicted: Float64Array<ArrayBufferLike>,
  particle: number,
  contacts: number,
) => number;

type SoftBodyCapsuleReaction = (
  id: string,
  particle: number,
  dx: number,
  dy: number,
  dz: number,
) => void;

type SoftBodyCapsuleSpatialReaction = (
  id: string,
  particle: number,
  dx: number,
  dy: number,
  dz: number,
  rx: number,
  ry: number,
  rz: number,
) => void;

function prepareSoftBodyContactProjection(
  colliders: readonly IAutoMovieSoftCollider[],
): (
  capsules: readonly IAutoMovieSoftBodyResolvedCapsule[] | null,
  react?: SoftBodyCapsuleReaction,
  reactSpatial?: SoftBodyCapsuleSpatialReaction,
) => SoftBodyContactProjection {
  const still: SoftBodyEscape[] = colliders.flatMap(
    (collider: IAutoMovieSoftCollider): SoftBodyEscape[] =>
      collider.kind === "plane"
        ? [prepareEscapePlane(collider)]
        : collider.kind === "sphere"
          ? [prepareEscapeSphere(collider)]
          : collider.kind === "box"
            ? [prepareEscapeBox(collider)]
            : [],
  );
  return (capsules, react, reactSpatial): SoftBodyContactProjection => {
    const escapes: SoftBodyEscape[] = [
      ...still,
      ...(capsules ?? []).map((capsule): SoftBodyEscape =>
        prepareEscapeCapsule(capsule, react, reactSpatial),
      ),
    ];
    return (predicted, particle, contacts): number => {
      const base: number = particle * 3;
      let total: number = contacts;
      for (const escape of escapes) {
        const wasX: number = predicted[base];
        const wasY: number = predicted[base + 1];
        const wasZ: number = predicted[base + 2];
        escape(predicted, base);
        if (
          predicted[base] !== wasX ||
          predicted[base + 1] !== wasY ||
          predicted[base + 2] !== wasZ
        ) ++total;
      }
      return total;
    };
  };
}

/*
 * Prepare the escape from a capsule's nearest segment point; zero axial distance
 * uses the original deterministic fallback axis.
 */
function prepareEscapeCapsule(
  capsule: IAutoMovieSoftBodyResolvedCapsule,
  react?: SoftBodyCapsuleReaction,
  reactSpatial?: SoftBodyCapsuleSpatialReaction,
): SoftBodyEscape {
  const sx: number = capsule.to.x - capsule.from.x;
  const sy: number = capsule.to.y - capsule.from.y;
  const sz: number = capsule.to.z - capsule.from.z;
  const span: number = sx * sx + sy * sy + sz * sz;
  const center: IAutoMovieVector3 | null =
    reactSpatial === undefined
      ? null
      : {
          x: capsule.from.x + sx / 2,
          y: capsule.from.y + sy / 2,
          z: capsule.from.z + sz / 2,
        };
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    const x: number = predicted[base];
    const y: number = predicted[base + 1];
    const z: number = predicted[base + 2];
    const along: number =
      span === 0
        ? 0
        : Math.max(
            0,
            Math.min(
              1,
              ((x - capsule.from.x) * sx +
                (y - capsule.from.y) * sy +
                (z - capsule.from.z) * sz) /
                span,
            ),
          );
    const closestX: number = capsule.from.x + sx * along;
    const closestY: number = capsule.from.y + sy * along;
    const closestZ: number = capsule.from.z + sz * along;
    let dx: number = x - closestX;
    let dy: number = y - closestY;
    let dz: number = z - closestZ;
    let reached: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (reached >= capsule.radius) return;
    if (reached === 0) {
      if (span === 0) {
        dx = 0;
        dy = 1;
        dz = 0;
      } else {
        // Cross the segment with the least-aligned cardinal axis, so the escape
        // direction is radial even for a vertical capsule.
        const length: number = Math.sqrt(span);
        const nx: number = sx / length;
        const ny: number = sy / length;
        const nz: number = sz / length;
        if (Math.abs(nx) <= Math.abs(ny) && Math.abs(nx) <= Math.abs(nz)) {
          dx = 0;
          dy = nz;
          dz = -ny;
        } else if (Math.abs(ny) <= Math.abs(nz)) {
          dx = -nz;
          dy = 0;
          dz = nx;
        } else {
          dx = ny;
          dy = -nx;
          dz = 0;
        }
        reached = Math.sqrt(dx * dx + dy * dy + dz * dz);
      }
      reached = reached === 0 ? 1 : reached;
    }
    const factor: number = capsule.radius / reached;
    const nextX: number = closestX + dx * factor;
    const nextY: number = closestY + dy * factor;
    const nextZ: number = closestZ + dz * factor;
    predicted[base] = nextX;
    predicted[base + 1] = nextY;
    predicted[base + 2] = nextZ;
    if (react !== undefined && (nextX !== x || nextY !== y || nextZ !== z))
      react(capsule.id, base / 3, nextX - x, nextY - y, nextZ - z);
    else if (
      reactSpatial !== undefined && (nextX !== x || nextY !== y || nextZ !== z)
    )
      reactSpatial(
        capsule.id,
        base / 3,
        nextX - x,
        nextY - y,
        nextZ - z,
        nextX - center!.x,
        nextY - center!.y,
        nextZ - center!.z,
      );
  };
}

/*
 * Prepare the move of a penetrating point along the admitted plane normal;
 * normal scale remains the domain validator's responsibility.
 */
function prepareEscapePlane(
  collider: IAutoMovieSoftColliderPlane,
): SoftBodyEscape {
  const normal: IAutoMovieVector3 = collider.normal;
  const length: number = Math.sqrt(
    normal.x * normal.x + normal.y * normal.y + normal.z * normal.z,
  );
  const nx: number = normal.x / length;
  const ny: number = normal.y / length;
  const nz: number = normal.z / length;
  const { offset } = collider;
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    const signed: number =
      nx * predicted[base] +
      ny * predicted[base + 1] +
      nz * predicted[base + 2];
    if (signed >= offset) return;
    const push: number = offset - signed;
    predicted[base] += nx * push;
    predicted[base + 1] += ny * push;
    predicted[base + 2] += nz * push;
  };
}

/*
 * Prepare the radial escape from a sphere, with the original centre fallback
 * when no radial direction exists.
 */
function prepareEscapeSphere(
  collider: IAutoMovieSoftColliderSphere,
): SoftBodyEscape {
  const { center, radius } = collider;
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    const dx: number = predicted[base] - center.x;
    const dy: number = predicted[base + 1] - center.y;
    const dz: number = predicted[base + 2] - center.z;
    const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (length >= radius) return;
    if (length === 0) {
      // A particle exactly at the centre has no radius to escape along. It leaves
      // upward, which is where furniture pushes fabric in a gravity field, and it
      // is stated rather than left to whichever axis happened to be first.
      predicted[base + 1] = center.y + radius;
      return;
    }
    const factor: number = radius / length;
    predicted[base] = center.x + dx * factor;
    predicted[base + 1] = center.y + dy * factor;
    predicted[base + 2] = center.z + dz * factor;
  };
}

/*
 * Prepare the escape through a box's strictly least-penetrated face; first-axis
 * and maximum-side ties preserve the original deterministic policy.
 */
function prepareEscapeBox(
  collider: IAutoMovieSoftColliderBox,
): SoftBodyEscape {
  const min: number[] = [collider.min.x, collider.min.y, collider.min.z];
  const max: number[] = [collider.max.x, collider.max.y, collider.max.z];
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    for (let axis: number = 0; axis < 3; ++axis)
      if (
        predicted[base + axis] <= min[axis] ||
        predicted[base + axis] >= max[axis]
      )
        return;
    let bestAxis: number = 0;
    let bestDepth: number = Infinity;
    let bestTarget: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const low: number = predicted[base + axis] - min[axis];
      const high: number = max[axis] - predicted[base + axis];
      const depth: number = low < high ? low : high;
      if (depth < bestDepth) {
        bestDepth = depth;
        bestAxis = axis;
        bestTarget = low < high ? min[axis] : max[axis];
      }
    }
    predicted[base + bestAxis] = bestTarget;
  };
}

/*
 * One boundary sample's resolved bones by bone index; the boundary admission
 * has already refused a repeated or missing bone.
 */
function bonesByIndex(
  bones: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolvedBones {
  const indexed: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const bone of bones) indexed[AutoMovieEngineBoneIndex[bone.bone]] = bone;
  return indexed;
}

/*
 * Overwrite each resolved hard target in the working position buffer, leaving
 * unrelated particles untouched.
 */
function applyResolvedAnchors(
  position: Float64Array<ArrayBufferLike>,
  anchors: readonly IAutoMovieSoftBodyResolvedAnchor[],
): void {
  for (const anchor of anchors) {
    const base: number = anchor.particle * 3;
    position[base] = anchor.position.x;
    position[base + 1] = anchor.position.y;
    position[base + 2] = anchor.position.z;
  }
}

/*
 * Normalize the admitted draught direction with the existing square-root
 * expression, or return zero for no wind.
 */
function windAxis(domain: Pick<ISoftDomain, "wind">): IAutoMovieVector3 {
  const wind: IAutoMovieSoftWind | null = domain.wind;
  if (wind === null) return { x: 0, y: 0, z: 0 };
  const length: number = Math.sqrt(
    wind.direction.x * wind.direction.x +
      wind.direction.y * wind.direction.y +
      wind.direction.z * wind.direction.z,
  );
  return {
    x: wind.direction.x / length,
    y: wind.direction.y / length,
    z: wind.direction.z / length,
  };
}

/*
 * Prepare the declared triangle gust, read at a fixed-clock time with the
 * existing binary64 ratio arithmetic.
 */
function prepareWindAcceleration(
  domain: Pick<ISoftDomain, "wind">,
): (t: number) => number {
  const wind: IAutoMovieSoftWind | null = domain.wind;
  if (wind === null) return (): number => 0;
  const { gustHz, acceleration, gustAcceleration } = wind;
  return (t: number): number => {
    const cycles: number = gustHz * t;
    const ratio: number = cycles - Math.floor(cycles);
    return acceleration + gustAcceleration * (4 * Math.abs(ratio - 0.5) - 1);
  };
}

/*
 * One declared state's anchor targets, none for no state.
 */
function resolveState(
  domain: Pick<ISoftDomain, "id" | "states">,
  state: string | null,
): readonly IAutoMovieSoftAnchorPose[] {
  if (state === null) return [];
  const named: IAutoMovieSoftNamedState | undefined = domain.states.find(
    (candidate: IAutoMovieSoftNamedState): boolean => candidate.id === state,
  );
  if (named === undefined) throw undeclaredState(domain, state);
  return named.anchors;
}

/*
 * Whether a domain declares a named state; none is always declared.
 */
function declaresState(
  domain: Pick<ISoftDomain, "states">,
  state: string | null,
): boolean {
  return (
    state === null ||
    domain.states.some(
      (candidate: IAutoMovieSoftNamedState): boolean => candidate.id === state,
    )
  );
}

/*
 * The refusal of a named state a domain does not declare.
 */
function undeclaredState(
  domain: Pick<ISoftDomain, "id">,
  state: string | null,
): Error {
  return new Error(
    `soft body "${domain.id}" does not declare a named state "${state}"`,
  );
}

interface SelectProductionLiveWearableSoftBodiesISelectProductionLiveWearableSoftBodiesResultItem<
  Domain extends Pick<IAutoMovieSoftBodyDomain, "id" | "anchors" | "colliders">,
> {
  domain: Domain;
  subjectIndex: number;
  maxSubjects: number;
}
