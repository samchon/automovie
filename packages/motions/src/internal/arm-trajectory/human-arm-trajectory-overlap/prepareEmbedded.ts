import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";
import {
  preparePlacedHumanArmColliders,
  type IPlacedHumanArmColliders,
} from "../../arm-shape/HumanArmShapes";
import { prepareHumanLinkCertificateCertify } from "../../limb-chain-placement/prepareHumanLinkCertificateCertify";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import { HumanArmTrajectoryShapeOwners } from "../clearance/HumanArmTrajectoryShapeOwners";
import type { HumanArmTrajectoryShapeOwnersOwner } from "../clearance/HumanArmTrajectoryShapeOwnersOwner";
import { emptyHumanArmTrajectoryBox } from "../clearance/emptyHumanArmTrajectoryBox";
import { humanArmTrajectoryBoxGap } from "../clearance/humanArmTrajectoryBoxGap";
import { includeHumanArmTrajectoryBall } from "../clearance/includeHumanArmTrajectoryBall";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type { HumanArmPart } from "../kinematics/HumanArmPart";
import type { IHumanArmPartnerFrame } from "../kinematics/IHumanArmPartnerFrame";
import { prepareReachesHumanArmCluster } from "../kinematics/prepareReachesHumanArmCluster";
import { HUMAN_ARM_HELD_DEPTH } from "../solver/HUMAN_ARM_HELD_DEPTH";
import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import type { IHumanArmTrajectoryClustersCluster } from "../solver/IHumanArmTrajectoryClustersCluster";
import { humanArmContactSkin } from "../solver/humanArmContactSkin";
import { readHumanArmExcessBucket } from "../solver/readHumanArmExcessBucket";
import type { BodyContacts } from "./BodyContacts";
import type { IClusterPart } from "./IClusterPart";
import type { IEmbedded as IHumanArmTrajectoryOverlapEmbedded } from "./IEmbedded";
import type { IReverseFrame } from "./IReverseFrame";
import { OWNERS } from "./OWNERS";
import { boundsOf } from "./boundsOf";
import { indexOf } from "./indexOf";
import { keep } from "./keep";
import { note } from "./note";
import { noteExact } from "./noteExact";
import { partOf } from "./partOf";
import { prepareBodyContacts } from "./prepareBodyContacts";
import { prepareCentres } from "./prepareCentres";
import { prepareReverseFrame } from "./prepareReverseFrame";

/*
 * Collision pairs against moving arm colliders: the two solved arms against
 * each other, the body's corners inside an arm, and the external solids read
 * exactly against it.
 * HumanArmTrajectoryPairs exposes these readings alongside the forward pairs.
 */

/**
 * Prepare each part's deepest corner inside the arm's colliders at a waypoint.
 *
 * Each body or external part also gets the signed solid contact where the
 * audit reads it. An own-body face can pass through an arm between its
 * probes, so both probe directions and the signed solid excess keep the same
 * audit reference. An own-body part is read against an arm shape first as one
 * link pair (`HumanAuditModel.certify`), with boxes separating disjoint pairs
 * before GJK. A pair certified clear past the cut stays unread with that
 * bound; the rest read their corners, each bounded first as
 * `HumanArmTrajectoryPairs.deepest` bounds its probes.
 *
 * @param c The context.
 * @param a The arm.
 * @param cut How far short of its bound a pair may be left unread,
 *   millimetres (`HumanArmTrajectoryPairs.CUT` where the reading's users need
 *   no more; negative, how little past it, for a reader that refuses only
 *   past a slack); every pair in reach is read when absent.
 * @returns The preparation by the waypoint, whose reader gives the pairs by
 *   body part and arm shape at the arm placed there. Its `excess` receives
 *   every bound the reading settles a corner or a solid by
 *   (`IHumanArmExcess`).
 * @see TrajOpt 23335de0a6, `trajopt/src/collision_terms.cpp`,
 *   `CollisionEvaluator::GetGradient`: the solid contact of an active link
 *   against any other link, whoever carries it.
 */
export function prepareEmbedded(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  cut: number = Infinity,
  only?: readonly number[],
): (
  k: number,
) => (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  excess?: IHumanArmExcess,
  existing?: IPlacedHumanArmColliders,
  stop?: (short: number) => boolean,
) => IHumanArmTrajectoryOverlapEmbedded[] {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
    c.setups[a]!.body.tangle;
  const bodyContactAt: ReturnType<typeof prepareBodyContacts> =
    prepareBodyContacts(c, a, only);
  const floor: number = cut / 1000;
  const certifies: boolean = floor < Infinity;
  // Each segment's bucket of the margin (`excess`).
  const buckets: readonly number[] = OWNERS.map(
    (owner: HumanArmSegment): number => readHumanArmExcessBucket(a, owner),
  );
  const maxZeroFloor: number = Math.max(0, floor);
  interface IExternal {
    readonly index: number;
    readonly box: HumanArmTrajectoryBox | undefined;
    readonly pressed: readonly number[] | undefined;
    readonly contacts: ReturnType<typeof AutoMovieCorePhysics.prepareShapePairContact>[];
  }
  interface IFrameEmbeddedStatic {
    readonly place: ReturnType<typeof preparePlacedHumanArmColliders>;
    readonly owners: readonly HumanArmTrajectoryShapeOwnersOwner[];
    readonly segments: readonly number[];
    readonly own: readonly HumanArmPart[];
    readonly held: readonly number[];
    readonly bounds: readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[];
    readonly centresAt: ReturnType<typeof prepareCentres>;
    readonly external: readonly IExternal[];
    readonly rows: number;
    readonly fixed: IReverseFrame;
    readonly parts: readonly IClusterPart[];
  }
  const staticByFrame: Map<
    IAutoMovieMotionHumanArmGeometry.IFrame,
    IFrameEmbeddedStatic
  > = new Map();
  const waypointCount: number = c.frames[a]!.length;
  const indices: readonly number[] =
    only ??
    Array.from({ length: waypointCount }, (_: unknown, i: number): number => i);
  const staticByWaypoint: (IFrameEmbeddedStatic | undefined)[] = new Array(
    waypointCount,
  );
  for (let idx: number = 0; idx < indices.length; ++idx) {
    const k: number = indices[idx]!;
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
    const existing: IFrameEmbeddedStatic | undefined = staticByFrame.get(frame);
    if (existing !== undefined) {
      staticByWaypoint[k] = existing;
      continue;
    }
    const owners: readonly HumanArmTrajectoryShapeOwnersOwner[] =
      HumanArmTrajectoryShapeOwners(frame.colliders);
    const segments: readonly number[] = owners.map(indexOf);
    const own: readonly HumanArmPart[] = owners.map(partOf);
    const held: readonly number[] = segments.map(
      (segment: number): number => buckets[segment]!,
    );
    const colliders: readonly IAutoMovieMotionHumanArmGeometry.IFrameCollider[] =
      frame.colliders.flatMap((collider) =>
        collider.shapes.map(() => collider),
      );
    let rows: number = 0;
    for (const { part } of frame.body) rows = Math.max(rows, part + 1);
    const fixed: IReverseFrame = prepareReverseFrame(frame);
    // Partition once in frame order. A part can occupy multiple clusters,
    // and only the solids outside the arm's own body, a prop's or another
    // person's, consume pressure and pair readers: an own-body part keeps its
    // reference in `prepareBodyContacts`.
    const byPart: IAutoMovieMotionHumanArmGeometry.IShape[][] = [];
    const external: IExternal[] = [];
    for (let index: number = 0; index < frame.shapes.length; ++index) {
      const shape: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[index]!;
      const part: number = shape.part;
      rows = Math.max(rows, part + 1);
      if (part < model.parts.length) {
        if (certifies) (byPart[part] ??= []).push(shape);
        continue;
      }
      const pressure = shape.pressed;
      external.push({
        index,
        box: certifies ? c.fixedBounds.world(shape) : undefined,
        pressed: pressure === undefined
          ? undefined
          : colliders.map((collider) =>
              pressure.bones.some((bone) => bone === collider.bone)
                ? -pressure.depth
                : 0,
            ),
        contacts: [],
      });
    }
    const parts: readonly IClusterPart[] = fixed.clusters.map(
      (cluster): IClusterPart => {
        const part: number = frame.body[cluster.start]!.part;
        const modelled: boolean = certifies && part < model.parts.length;
        const offset: number = modelled ? model.parts[part]!.offset : 0;
        const bounds: HumanArmTrajectoryBox = emptyHumanArmTrajectoryBox();
        if (certifies)
          for (let i: number = cluster.start; i < cluster.end; ++i)
            includeHumanArmTrajectoryBall(bounds, frame.body[i]!.point, 0);
        return {
          part,
          offset,
          bounds,
          certify: prepareHumanLinkCertificateCertify(offset),
          related: colliders.map(
            (collider) => frame.related[part]?.[collider.part] === true,
          ),
          shapes: byPart[part]?.map((shape) => c.fixedSolid(shape)) ?? [],
        };
      },
    );
    const built: IFrameEmbeddedStatic = {
      place: c.placeColliders?.(frame) ?? preparePlacedHumanArmColliders(frame),
      owners,
      segments,
      own,
      held,
      bounds: boundsOf(frame),
      centresAt: prepareCentres(frame),
      external,
      rows,
      fixed,
      parts,
    };
    staticByFrame.set(frame, built);
    staticByWaypoint[k] = built;
  }
  return (
    k: number,
  ): ((
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    excess?: IHumanArmExcess,
    existing?: IPlacedHumanArmColliders,
    stop?: (short: number) => boolean,
  ) => IHumanArmTrajectoryOverlapEmbedded[]) => {
    const frame: IHumanArmPartnerFrame = c.frames[a]![k]!;
    const {
      place,
      owners,
      segments,
      own,
      held,
      bounds,
      centresAt,
      external,
      rows,
      fixed,
      parts,
    }: IFrameEmbeddedStatic = staticByWaypoint[k]!;
    // A turning hand or forearm can sweep over a non-rested body corner between
    // two samples during both free transports and moving holds. Keep the
    // forward cast's spatial reserve on non-rested reverse readings at every
    // interior moving frame.
    const free: boolean = !c.still && k > 0 && k < c.n - 1;
    const reserve: number = free ? AutoMovieCoreFilmTolerance.REFINEMENT : 0;
    const strict: IHumanArmPartnerFrame["uncompressed"] = frame.uncompressed;
    const bodyContacts: BodyContacts = bodyContactAt(k, reserve);
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      excess?: IHumanArmExcess,
      existing?: IPlacedHumanArmColliders,
      stop?: (short: number) => boolean,
    ): IHumanArmTrajectoryOverlapEmbedded[] => {
      const out: IHumanArmTrajectoryOverlapEmbedded[] = [];
      const colliding: IPlacedHumanArmColliders = existing ?? place(placed);
      const mine: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
        colliding.shapes;
      // Where each obstacle part's pair with each of the arm's shapes lies
      // in `out`, -1 for none yet.
      const width: number = mine.length;
      const places: Int32Array = new Int32Array(rows * width).fill(-1);
      const shapeBounds = colliding.bounds;
      bodyContacts(mine, shapeBounds, out, excess);
      if (stop !== undefined) {
        for (let oIdx: number = 0; oIdx < out.length; ++oIdx)
          if (stop(out[oIdx]!.short)) return out;
      }
      // Each segment's sphere screens the corners before its shapes.
      const centres: readonly IAutoMovieVector3[] = centresAt(placed);
      const c0: IAutoMovieVector3 = centres[0]!;
      const c1: IAutoMovieVector3 = centres[1]!;
      const c2: IAutoMovieVector3 = centres[2]!;
      const r0: number = bounds[0]!.radius;
      const r1: number = bounds[1]!.radius;
      const r2: number = bounds[2]!.radius;
      // Candidate indices are shared only by the corners of the current
      // cluster. Keep the original order for equal-depth witnesses.
      const candidates: number[] = [];
      // One bit per segment in OWNERS order. A margin reader needs all
      // three distances even if a segment has no candidate shape.
      let active: number = (1 << OWNERS.length) - 1;
      function visit(
        corner: IAutoMovieMotionHumanArmGeometry.IFrame["body"][number],
        i: number,
        part: IClusterPart,
        certificate: (index: number) => number,
      ): boolean {
        const cp: IAutoMovieVector3 = corner.point;
        const cpx: number = cp.x;
        const cpy: number = cp.y;
        const cpz: number = cp.z;
        const g0: number =
          (active & 1) === 0
            ? Infinity
            : distance3(cpx - c0.x, cpy - c0.y, cpz - c0.z) - r0;
        const g1: number =
          (active & 2) === 0
            ? Infinity
            : distance3(cpx - c1.x, cpy - c1.y, cpz - c1.z) - r1;
        const g2: number =
          (active & 4) === 0
            ? Infinity
            : distance3(cpx - c2.x, cpy - c2.y, cpz - c2.z) - r2;
        const cl0: boolean = g0 < HUMAN_ARM_TRAJECTORY_REACH;
        const cl1: boolean = g1 < HUMAN_ARM_TRAJECTORY_REACH;
        const cl2: boolean = g2 < HUMAN_ARM_TRAJECTORY_REACH;
        // A segment's sphere screens its probes, not its shapes: a shape
        // stands off the corner by the sphere's gap less how far the segment's
        // shapes reach past its sphere.
        if (excess !== undefined) {
          if (!cl0)
            note(excess, buckets[0]!, -1000 * (g0 - fixed.overhang[0]!));
          if (!cl1)
            note(excess, buckets[1]!, -1000 * (g1 - fixed.overhang[1]!));
          if (!cl2)
            note(excess, buckets[2]!, -1000 * (g2 - fixed.overhang[2]!));
        }
        if (!cl0 && !cl1 && !cl2) return false;
        const row: number = part.part * width;
        const count: number = excess === undefined ? candidates.length : width;
        for (let slot: number = 0; slot < count; ++slot) {
          const j: number = excess === undefined ? candidates[slot]! : slot;
          const seg: number = segments[j]!;
          if (seg === 0 ? !cl0 : seg === 1 ? !cl1 : !cl2) continue;
          const shape: IAutoMovieMotionHumanArmGeometry.IShape = mine[j]!;
          const sc: IAutoMovieVector3 = shape.centre;
          const apart: number =
            distance3(cpx - sc.x, cpy - sc.y, cpz - sc.z) - shape.radius;
          if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
            if (excess !== undefined) note(excess, held[j]!, -1000 * apart);
            continue;
          }
          if (excess !== undefined && part.related[j]) continue;
          const rested: boolean = c.lying(a, k, own[j]!, corner.bone);

          if (certifies && !rested && apart > floor) {
            const boundShort: number = -1000 * apart;
            if (places[row + j]! < 0)
              keep(out, places, row + j, {
                corner: i,
                point: cp,
                shape,
                index: j,
                owner: owners[j]!,
                bone: corner.bone,
                short: boundShort,
                rested: false,
              });
            if (excess !== undefined) note(excess, held[j]!, boundShort);
            if (stop?.(boundShort)) return true;
            continue;
          }
          const least: number = rested ? -Infinity : certificate(j);
          if (least > floor) {
            const boundShort: number = -1000 * least;
            if (places[row + j]! < 0)
              keep(out, places, row + j, {
                corner: i,
                point: cp,
                shape,
                index: j,
                owner: owners[j]!,
                bone: corner.bone,
                short: boundShort,
                rested: false,
              });
            if (excess !== undefined)
              note(excess, held[j]!, -1000 * Math.max(least, apart));
            if (stop?.(boundShort)) return true;
            continue;
          }
          const known: IHumanArmTrajectoryOverlapEmbedded | undefined =
            out[places[row + j]!];
          const depth: number = c.inside(a, k, i, j);
          const allowance: number =
            !rested && free && depth < 0 ? Math.min(0, depth + reserve) : depth;

          // Bounded as `deepest`: the bounding sphere and the hull's box
          // bound the distance from below, and a corner they show no deeper
          // than the pair's deepest so far is not read exactly.
          const boxReader = colliding.boxDistance(j);
          const bound: number =
            1000 * (allowance - Math.max(apart, boxReader(cp)));
          if (known !== undefined && bound <= known.short) continue;
          if (bound < -cut && !rested) {
            if (excess !== undefined) note(excess, held[j]!, bound);
            if (known === undefined)
              keep(out, places, row + j, {
                corner: i,
                point: cp,
                shape,
                index: j,
                owner: owners[j]!,
                bone: corner.bone,
                short: bound,
                rested: false,
              });
            if (stop?.(bound)) return true;
            continue;
          }
          const distance: number = colliding.distance(j)(cp, cp);
          const short: number = 1000 * (allowance - distance);
          if (excess !== undefined)
            noteExact(excess, held[j]!, short, distance);
          if (known === undefined || short > known.short) {
            keep(out, places, row + j, {
              corner: i,
              point: cp,
              shape,
              index: j,
              owner: owners[j]!,
              bone: corner.bone,
              short,
              rested,
            });
            if (stop?.(short)) return true;
          }
        }
        return false;
      }

  // Each solid outside the arm's own body, read exactly against each
  // of the arm's shapes by the two solids' convex distance
  // (`AutoMovieCorePhysics.shapePairContact`, GJK and its penetration
  // depth), with no corner to pass between: the pair keeps its deepest
  // solid of the part. A rigid solid keeps its exact surface; another may
  // take a skin's depth, none where the segment is declared to lie on it;
  // a part the segment declares pressed on it (a pinch's pads on the
  // support under a small item) may sink to its declared depth either way.
      for (const { index, box: fixedBox, pressed, contacts } of external) {
        const s: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[index]!;
        const row: number = s.part * width;
        const corner: number = frame.body.length + index;
        for (let j: number = 0; j < width; ++j) {
          const shape: IAutoMovieMotionHumanArmGeometry.IShape = mine[j]!;
          const apart: number =
            distance3(
              s.centre.x - shape.centre.x,
              s.centre.y - shape.centre.y,
              s.centre.z - shape.centre.z,
            ) -
            s.radius -
            shape.radius;
          if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
            if (excess !== undefined) note(excess, held[j]!, -1000 * apart);
            continue;
          }
          const rested: boolean = c.lying(a, k, own[j]!, s.bone);
          const skin: number = humanArmContactSkin(
            frame,
            own[j]!,
            s.part,
            rested,
          );
          const compression: number = shape.part < model.parts.length
            ? skin
            : Math.min(skin, HUMAN_ARM_HELD_DEPTH);
          // Another person's pair has one margin, as `getCollisionMargin`
          // gives: none where the displayed pair must not compress.
          const allowance: number = s.external === true
            ? Math.min(s.rigid === true ? 0 : -compression, pressed?.[j] ?? 0)
            : strict?.get(s.part)?.has(shape.bone as AutoMovieHumanoidBone)
              ? 0
              : -compression;
          const known: IHumanArmTrajectoryOverlapEmbedded | undefined = out[places[row +
            j]!];

          // The bounding spheres bound the distance from below, as the
          // corners' screen does.
          const boxed: number = fixedBox === undefined
            ? -Infinity
            : humanArmTrajectoryBoxGap(fixedBox, shapeBounds(j));
          const distance: number = boxed > 0 ? Math.max(boxed, apart) : apart;
          const bound: number = 1000 * (allowance - distance);
          if (known !== undefined && bound <= known.short) continue;
          if (bound < -cut && !rested) {
            if (excess !== undefined) note(excess, held[j]!, bound);
            if (known === undefined)
              keep(out, places, row + j, {
                corner,
                point: s.centre,
                shape,
                index: j,
                owner: owners[j]!,
                bone: s.bone,
                short: bound,
                rested: false,
              });
            if (stop?.(bound)) return out;
            continue;
          }
          // Only a pair surviving both bounds needs convex geometry.
          const read = contacts[j] ??= AutoMovieCorePhysics.prepareShapePairContact(
            s.shape, shape.shape,
          );
          const contact: IAutoMoviePhysicalShapePairContact = read(
            s.pose,
            shape.pose,
          );
          const short: number = 1000 * (allowance - contact.distance);
          if (excess !== undefined)
            noteExact(excess, held[j]!, short, contact.distance);
          if (known === undefined || short > known.short) {
            keep(out, places, row + j, {
              corner,
              // The prop is the first solid. Differentiate the arm's
              // witness in the direction of increasing separation.
              point: contact.pointB,
              direction: contact.normal,
              shape,
              index: j,
              owner: owners[j]!,
              bone: s.bone,
              short,
              rested,
            });
            if (stop?.(short)) return out;
          }
        }
      }

  // A part's corners all lie within its cluster's sphere, so a cluster
  // whose sphere lies past the reach of every segment's sphere holds no
  // corner any segment's screen keeps (the triangle inequality), and its
  // corners are not read one by one: the bounding-volume hierarchy's
  // first level. The clusters run over the corners in their order, so the
  // corners read and the pairs found are those of a reading of each.
      for (let index: number = 0; index < fixed.clusters.length; ++index) {
        const cluster: IHumanArmTrajectoryClustersCluster =
          fixed.clusters[index]!;
        const reaches: ReturnType<typeof prepareReachesHumanArmCluster> =
          fixed.reaches[index]!;
        const upperNear: boolean = reaches(c0, r0);
        const lowerNear: boolean = reaches(c1, r1);
        const handNear: boolean = reaches(c2, r2);
        if (!upperNear && !lowerNear && !handNear) {
          // Every corner of the cluster stands at least its sphere's gap
          // from each segment's sphere, less the segment's shapes'
          // overhang.
          if (excess !== undefined) {
            note(
              excess,
              buckets[0]!,
              -1000 *
                (distance3(
                  cluster.centre.x - c0.x,
                  cluster.centre.y - c0.y,
                  cluster.centre.z - c0.z,
                ) -
                  cluster.radius -
                  r0 -
                  fixed.overhang[0]!),
            );
            note(
              excess,
              buckets[1]!,
              -1000 *
                (distance3(
                  cluster.centre.x - c1.x,
                  cluster.centre.y - c1.y,
                  cluster.centre.z - c1.z,
                ) -
                  cluster.radius -
                  r1 -
                  fixed.overhang[1]!),
            );
            note(
              excess,
              buckets[2]!,
              -1000 *
                (distance3(
                  cluster.centre.x - c2.x,
                  cluster.centre.y - c2.y,
                  cluster.centre.z - c2.z,
                ) -
                  cluster.radius -
                  r2 -
                  fixed.overhang[2]!),
            );
          }
          continue;
        }
        const part: IClusterPart = parts[index]!;
        // As for the segment spheres above, one separating sphere rules
        // out every corner. An excess reader still needs the individual
        // distance bounds for the skipped shapes.
        if (excess === undefined) {
          candidates.length = 0;
          active = 0;
          for (let j: number = 0; j < width; ++j) {
            const segment: number = segments[j]!;
            if (
              segment === 0 ? !upperNear : segment === 1 ? !lowerNear : !handNear
            )
              continue;
            if (part.related[j]) continue;
            const shape: IAutoMovieMotionHumanArmGeometry.IShape = mine[j]!;
            if (reaches(shape.centre, shape.radius)) {
              candidates.push(j);
              active |= 1 << segment;
            }
          }
          if (candidates.length === 0) continue;
        }
        // A solid certificate is shared by the cluster's corners, but
        // only corners admitted by the screens and outside a declared
        // rest can consume it.
        const certificates: number[] = [];
        function certificate(j: number): number {
          if (part.shapes.length === 0) return -Infinity;
          const cached: number | undefined = certificates[j];
          if (cached !== undefined) return cached;
          const shape: IAutoMovieMotionHumanArmGeometry.IShape = mine[j]!;
          if (excess !== undefined && !reaches(shape.centre, shape.radius))
            return (certificates[j] = -Infinity);
          const gap: number = humanArmTrajectoryBoxGap(
            part.bounds,
            shapeBounds(j),
          );
          if (gap > maxZeroFloor) return (certificates[j] = gap);
          const arm: readonly AutoMovieCorePhysicsGjkTypes.ISolid[] = [
            colliding.solid(j),
          ];
          let least: number = Infinity;
          for (const solid of part.shapes) {
            const v: number = part.certify(arm, solid(), floor);
            // A single failed certificate sends this pair back to its
            // corners. Only a successful one needs the minimum gap.
            if (v <= floor) return (certificates[j] = v);
            if (v < least) least = v;
          }
          return (certificates[j] = least);
        }
        for (let i: number = cluster.start; i < cluster.end; ++i)
          if (visit(frame.body[i]!, i, part, certificate)) return out;
      }
      return out;
    };
  };
}

/** Exact Euclidean norm matching AutoMovieCoreVector3.distance. */
function distance3(dx: number, dy: number, dz: number): number {
  const largest: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  return largest > 0 && (largest < 2 ** -511 || largest > 2 ** 511)
    ? Math.hypot(dx, dy, dz)
    : Math.sqrt(dx * dx + dy * dy + dz * dz);
}
