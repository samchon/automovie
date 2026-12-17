import {
  AutoMovieCoreQuaternion,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePlacedHumanArmColliders,
  prepareRelativeHumanArmShape,
  type IPlacedHumanArmColliders,
} from "../../arm-shape/HumanArmShapes";
import { prepareHumanLinkCertificateCertify } from "../../limb-chain-placement/prepareHumanLinkCertificateCertify";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import type { IHumanArmSweepStepTravel } from "../clearance/IHumanArmSweepStepTravel";
import { humanArmTrajectoryBoxGap } from "../clearance/humanArmTrajectoryBoxGap";
import { isHumanArmTrajectoryBoxSeparated } from "../clearance/isHumanArmTrajectoryBoxSeparated";
import { prepareHumanArmSweepBound } from "../clearance/prepareHumanArmSweepBound";
import { prepareHumanArmSweepHalfStepCarry } from "../clearance/prepareHumanArmSweepHalfStepCarry";
import { prepareHumanArmSweepHalfStepPoint } from "../clearance/prepareHumanArmSweepHalfStepPoint";
import { prepareHumanArmSweepHalfStepTravel } from "../clearance/prepareHumanArmSweepHalfStepTravel";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type { HumanArmLinkStations } from "../kinematics/HumanArmLinkStations";
import type { IHumanArmTrajectoryLinksLink } from "../kinematics/IHumanArmTrajectoryLinksLink";
import { prepareHumanArmShapeSkip } from "../kinematics/prepareHumanArmShapeSkip";
import { prepareHumanArmTrajectoryLinks } from "../kinematics/prepareHumanArmTrajectoryLinks";
import { castHumanArmLink } from "../solver/castHumanArmLink";
import { prepareHumanArmTrajectoryDeepestStep } from "../solver/prepareHumanArmTrajectoryDeepestStep";
import type { IReachable } from "./IReachable";
import type { ISwept as IHumanArmTrajectorySweepSwept } from "./ISwept";
import { samePose } from "./samePose";

/*
 * The arm's collider probes swept between two read waypoints of its trajectory
 * (`HumanArmTrajectoryModel`): each part's trajectory from one to the next is read
 * through its place at every frame between, each frame step its chord, against
 * every shape near it (TrajOpt's continuous-time check, Schulman et al. 2013,
 * section V, its long steps subdivided into several casts as trajopt's
 * `longest_valid_segment_length` does), certified first by the parts' cast
 * hulls (`links`). The trajectory is read with the waypoints' own collision model,
 * the arm's colliders, as TrajOpt's continuous term casts the same active
 * links' geometry its discrete term reads (`CastCollisionEvaluator`,
 * tesseract-robotics/trajopt trajopt/src/collision_terms.cpp lines 976-1000
 * and 1050-1136 at commit 23335de0a6828163cebdd165dd440403a96d2dd7,
 * Apache-2.0). Every frame step is its own reading, one contact as each of
 * trajopt's subdivided casts is, and one reading serves the merit and the
 * convex model of the same iterate.
 */

/**
 * Prepare an arm's audit probes swept over one interval between waypoints.
 *
 * They cover the piecewise-linear probe paths between the waypoints the pairs read
 * (`HumanArmTrajectoryPairs.deepest`). Each audit part is read against each
 * near shape first by its swept probe box. A candidate is read as one link
 * pair over the interval: the cast hull of its solids through every frame,
 * TrajOpt's hull of consecutive poses (Schulman et al. 2014, section IV-B;
 * `HumanArmTrajectoryLinks.cast`, `HumanAuditModel.certify`). Where that cast
 * does not keep the shape clear, it casts per frame step, skipping a step an
 * earlier certified clearance still covers by conservative advancement
 * (Mirtich 1996; `prepareHumanArmSweepBound`). Only on a failing step is it
 * read probe by probe. A probe's step is its chord in the shape's frame at the
 * interval's first waypoint, uncorrected, as TrajOpt's cast is. This is
 * a solver term. It does not bound the deviation of a rotating link or
 * an interpolated joint from that chord.
 *
 * Each step a part passes its allowance on is one sweep, its deepest probe's,
 * as each of TrajOpt's subdivided casts is one contact (section IV-C). The
 * merit counts each, and the convex model linearises each at both frames, so
 * a miss spanning several steps moves at every one. Every allowance is at
 * most zero, so a cast certified clear lets no probe pass its allowance
 * anywhere it covers.
 *
 * @param c The context.
 * @param a The arm.
 * @param only The waypoints needed by this reader.
 * @param refuseAboveMm A candidate verdict needs only the first violation
 *   strictly past this limit. Omit it for the repair model's full readings.
 * @returns The preparation by the interval's first waypoint and the
 *   waypoints on the way to its last, whose reader gives the sweeps of the
 *   physical parts, at the arm placed at every waypoint, with its collider
 *   probes, and the arm on the way to the interval's last waypoint.
 */
export function prepareLinks(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  only?: readonly number[],
  refuseAboveMm?: number,
): (
  k: number,
  path: readonly number[],
) => (
  placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
  colliders?: (at: number) => IPlacedHumanArmColliders,
  stations?: HumanArmLinkStations,
) => IHumanArmTrajectorySweepSwept[] {
  const identityTurn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  const identityCarry: ReturnType<typeof prepareHumanArmSweepHalfStepCarry> = (
    p: IAutoMovieVector3,
  ) => ({ point: p, turn: identityTurn });
  const tangleParts: IAutoMovieMotionHumanArmGeometry.ISetup["body"]["tangle"]["parts"] =
    c.setups[a]!.body.tangle.parts;
  interface IStationarySweep {
    readonly reachableIndices: readonly number[];
    readonly boxes: readonly HumanArmTrajectoryBox[];
    readonly shapes: readonly IAutoMovieMotionHumanArmGeometry.IShape[];
    readonly fixedSolids: readonly ReturnType<IHumanArmTrajectoryModelContext["fixedSolid"]>[];
    readonly related: readonly (readonly boolean[])[];
  }
  interface IFrameSweepStatic {
    readonly pointOf: ReturnType<typeof prepareHumanArmSweepHalfStepPoint>;
    readonly linked: ReturnType<typeof prepareHumanArmTrajectoryLinks>;
    readonly partShapeIndices: readonly (readonly number[] | undefined)[];
    readonly placeColliders: ReturnType<typeof preparePlacedHumanArmColliders>;
    readonly audited: readonly number[];
    readonly certify: readonly ReturnType<typeof prepareHumanLinkCertificateCertify>[];
    readonly stationary?: IStationarySweep;
  }
  // Prepare each frame's sweep metadata and stationary boxes once.
  const frameCache: Map<
    IAutoMovieMotionHumanArmGeometry.IFrame,
    IFrameSweepStatic
  > = new Map();
  const waypointCount: number = c.frames[a]!.length;
  const indices: readonly number[] =
    only ??
    Array.from({ length: waypointCount }, (_: unknown, i: number): number => i);
  const frameStaticsByWaypoint: (IFrameSweepStatic | undefined)[] = new Array(
    waypointCount,
  );
  for (let idx: number = 0; idx < indices.length; ++idx) {
    const at: number = indices[idx]!;
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![at]!;
    const existing: IFrameSweepStatic | undefined = frameCache.get(frame);
    if (existing !== undefined) {
      frameStaticsByWaypoint[at] = existing;
      continue;
    }
    const audited: readonly number[] = frame.surface
      .map(
        ({ segment }: IAutoMovieMotionHumanArmGeometry.IFrameProbe): number =>
          segment,
      )
      .filter(
        (part: number, i: number, parts: readonly number[]): boolean =>
          i === 0 || parts[i - 1] !== part,
      );
    const certify: IFrameSweepStatic["certify"] = audited.map((part: number) =>
      prepareHumanLinkCertificateCertify(
        part < tangleParts.length ? tangleParts[part]!.offset : 0,
      ),
    );
    const partShapeIndices: (number[] | undefined)[] = [];
    let shapeCursor: number = 0;
    for (let ci: number = 0; ci < frame.colliders.length; ++ci) {
      const collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider =
        frame.colliders[ci]!;
      const count: number = collider.shapes.length;
      if (count !== 0) {
        let list: number[] | undefined = partShapeIndices[collider.part];
        if (list === undefined) {
          list = [];
          partShapeIndices[collider.part] = list;
        }
        for (let s: number = 0; s < count; ++s) list.push(shapeCursor + s);
      }
      shapeCursor += count;
    }
    const reachableIndices: readonly number[] = c.reachable[a]![at]!;
    const hasRepeatedFrame: boolean =
      (at + 1 < c.n && c.frames[a]![at + 1] === frame) ||
      (at > 0 && c.frames[a]![at - 1] === frame);
    let stationary: IStationarySweep | undefined;
    if (hasRepeatedFrame) {
      const boxes: HumanArmTrajectoryBox[] = new Array(reachableIndices.length);
      const shapes: IAutoMovieMotionHumanArmGeometry.IShape[] = new Array(
        reachableIndices.length,
      );
      const fixedSolids: ReturnType<
        IHumanArmTrajectoryModelContext["fixedSolid"]
      >[] = new Array(reachableIndices.length);
      const related: (readonly boolean[])[] = new Array(
        reachableIndices.length,
      );
      for (let rIdx: number = 0; rIdx < reachableIndices.length; ++rIdx) {
        const shape: number = reachableIndices[rIdx]!;
        const s: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[shape]!;
        boxes[rIdx] = c.fixedBounds.world(s);
        shapes[rIdx] = s;
        fixedSolids[rIdx] = c.fixedSolid(s);
        related[rIdx] = audited.map(
          (part: number): boolean => frame.related[part]?.[s.part] === true,
        );
      }
      stationary = {
        reachableIndices,
        boxes,
        shapes,
        fixedSolids,
        related,
      };
    }
    const built: IFrameSweepStatic = {
      pointOf: prepareHumanArmSweepHalfStepPoint(frame),
      linked:
        c.linksOf?.(a, frame) ?? prepareHumanArmTrajectoryLinks(c, a, at),
      partShapeIndices,
      placeColliders:
        c.placeColliders?.(frame) ?? preparePlacedHumanArmColliders(frame),
      audited,
      certify,
      ...(stationary === undefined ? {} : { stationary }),
    };
    frameCache.set(frame, built);
    frameStaticsByWaypoint[at] = built;
  }
  return (
    k: number,
    path: readonly number[],
  ): ((
    placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
    colliders?: (at: number) => IPlacedHumanArmColliders,
    stations?: HumanArmLinkStations,
  ) => IHumanArmTrajectorySweepSwept[]) => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
    const frameStatic: IFrameSweepStatic = frameStaticsByWaypoint[k]!;
    const allSameFrame: boolean = path.every(
      (at: number): boolean => c.frames[a]![at] === frame,
    );
    // Reachability at one waypoint bounds the entire chord only inside
    // the same fixed shoulder ball. An obstacle outside that ball at both
    // endpoints may cross it between them. Keep opening-frame order.
    const opening: readonly number[] = c.reachable[a]![k]!;
    const reachableIndices: readonly number[] =
      allSameFrame || opening.length === frame.shapes.length
        ? opening
        : Array.from(
            { length: frame.shapes.length },
            (_: unknown, i: number): number => i,
          );
    if (
      reachableIndices.length === 0 ||
      frameStatic.audited.length === 0 ||
      path.length === 0
    )
      return (): IHumanArmTrajectorySweepSwept[] => [];
    const frames: readonly number[] = [k, ...path];
    const points: readonly ReturnType<typeof prepareHumanArmSweepHalfStepPoint>[] =
      allSameFrame
        ? new Array(frames.length).fill(frameStatic.pointOf)
        : frames.map((at: number) => frameStaticsByWaypoint[at]!.pointOf);
    const travel: IHumanArmSweepStepTravel =
      prepareHumanArmSweepHalfStepTravel(frame, k, path, points);
    const linked: ReturnType<typeof prepareHumanArmTrajectoryLinks> =
      frameStatic.linked;
    const frameStatics: readonly IFrameSweepStatic[] = allSameFrame
      ? new Array(frames.length).fill(frameStatic)
      : frames.map((at: number) => frameStaticsByWaypoint[at]!);
    const { audited, certify }: IFrameSweepStatic = frameStatic;
    const clock: readonly number[] = frames.map((at: number): number =>
      Math.abs(c.times[at]! - c.times[k]!),
    );
    const frameCount: number = frames.length;
    const stationaryCarries: readonly ReturnType<
      typeof prepareHumanArmSweepHalfStepCarry
    >[] = new Array(frameCount).fill(identityCarry);
    const carryKindsList: (Uint8Array | undefined)[] = new Array<
      Uint8Array | undefined
    >(reachableIndices.length);
    const carryScalarsList: (Float64Array | undefined)[] = new Array<
      Float64Array | undefined
    >(reachableIndices.length);
    let reachable: readonly IReachable[];
    const precomputedStationary: IStationarySweep | undefined =
      allSameFrame &&
      frameStatic.stationary !== undefined &&
      frameStatic.stationary.reachableIndices === reachableIndices
        ? frameStatic.stationary
        : undefined;
    if (precomputedStationary !== undefined) {
      reachable = reachableIndices.map(
        (shape: number, rIdx: number): IReachable => ({
          box: precomputedStationary.boxes[rIdx]!,
          fixed: true,
          carries: stationaryCarries,
          index: shape,
          shape: precomputedStationary.shapes[rIdx]!,
          fixedSolid: precomputedStationary.fixedSolids[rIdx]!,
          related: precomputedStationary.related[rIdx]!,
        }),
      );
    } else {
      reachable = reachableIndices.map(
        (shape: number, rIdx: number): IReachable => {
          const s: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[shape]!;
          const box: HumanArmTrajectoryBox = c.fixedBounds.world(s);
          const fixed: boolean = path.every((at: number): boolean => {
            const then: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
              c.frames[a]![at]!.shapes[shape];
            return (
              then === undefined ||
              then.part !== s.part ||
              then.bone !== s.bone ||
              samePose(s.pose, then.pose)
            );
          });
          let carries: readonly ReturnType<typeof prepareHumanArmSweepHalfStepCarry>[];
          if (fixed) {
            carries = stationaryCarries;
          } else {
            // The box and exact chord use the same relative transform.
            // Match the half-step reader's identity for a missing segment.
            const moving: ReturnType<typeof prepareHumanArmSweepHalfStepCarry>[] =
              new Array(frameCount).fill(identityCarry);
            carries = moving;
            const kinds: Uint8Array = new Uint8Array(frameCount);
            const scalars: Float64Array = new Float64Array(frameCount * 10);
            const nowPos: IAutoMovieVector3 = s.pose.position;
            const nowRot: IAutoMovieQuaternion = s.pose.rotation;
            for (let i: number = 1; i < frameCount; ++i) {
              const there: number = frames[i]!;
              if (there === k) continue;
              const next: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
                c.frames[a]![there]!.shapes[shape];
              if (
                next === undefined ||
                next.bone !== s.bone ||
                next.part !== s.part
              )
                continue;
              kinds[i] = 1;
              const turn: IAutoMovieQuaternion =
                AutoMovieCoreQuaternion.multiply(
                  nowRot,
                  AutoMovieCoreQuaternion.inverse(next.pose.rotation),
                );
              travel.include(shape, next.pose.position, turn);
              moving[i] = prepareRelativeHumanArmShape(s, next, turn);
              const o: number = i * 10;
              scalars[o] = nowPos.x;
              scalars[o + 1] = nowPos.y;
              scalars[o + 2] = nowPos.z;
              scalars[o + 3] = next.pose.position.x;
              scalars[o + 4] = next.pose.position.y;
              scalars[o + 5] = next.pose.position.z;
              scalars[o + 6] = turn.x;
              scalars[o + 7] = turn.y;
              scalars[o + 8] = turn.z;
              scalars[o + 9] = turn.w;
            }
            carryKindsList[rIdx] = kinds;
            carryScalarsList[rIdx] = scalars;
          }
          return {
            box,
            fixed,
            carries,
            index: shape,
            shape: s,
            fixedSolid: c.fixedSolid(s),
            related: audited.map(
              (part: number): boolean => frame.related[part]?.[s.part] === true,
            ),
          };
        },
      );
    }
    const skip: ReturnType<typeof prepareHumanArmShapeSkip> | undefined =
      allSameFrame || reachableIndices.some((index: number): boolean => travel.shapes[index]! < Infinity)
        ? prepareHumanArmShapeSkip(reachable, travel.shapes)
        : undefined;
    return (
      placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
      colliders?: (at: number) => IPlacedHumanArmColliders,
      stations?: HumanArmLinkStations,
    ): IHumanArmTrajectorySweepSwept[] => {
      const from: IAutoMovieMotionHumanArmGeometry.IPlaced = placed[k]!;
      const fromProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
        from.probes;
      const out: IHumanArmTrajectorySweepSwept[] = [];
      const parts: IHumanArmTrajectoryLinksLink[] = stations === undefined
        ? linked(from, colliders?.(k))
        : (stations[k] ??= linked(from, colliders?.(k)));

      // The part's sphere screens the shape's over what either travels on the
      // way. Prepare the solids once only when there is a cast to certify.
      const closeForPart: IReachable[] = [];
      let stepColliders: (IPlacedHumanArmColliders | undefined)[] | undefined;
      for (let p: number = 0; p < parts.length; ++p) {
        closeForPart.length = 0;
        const link: IHumanArmTrajectoryLinksLink = parts[p]!;
        const linkProbes: readonly number[] = link.probes;
        const linkProbeCount: number = linkProbes.length;
        const travelled: number = skip === undefined
          ? 0
          : travel.probes(placed, linkProbes);
        const lcx: number = link.centre.x;
        const lcy: number = link.centre.y;
        const lcz: number = link.centre.z;
        const lr: number = link.radius;
        const reachPlusTravelled: number = HUMAN_ARM_TRAJECTORY_REACH +
          travelled;
        let swept: HumanArmTrajectoryBox | undefined;
        // Every obstacle's own first frame has an identity carry. Keep the
        // initial bounds in scalars, with no allocation for a rejected link.
        let initial: boolean = false;
        let startMinX: number = Infinity;
        let startMinY: number = Infinity;
        let startMinZ: number = Infinity;
        let startMaxX: number = -Infinity;
        let startMaxY: number = -Infinity;
        let startMaxZ: number = -Infinity;
        for (let rIdx: number = 0; rIdx < reachable.length; ++rIdx) {
          if (skip !== undefined)
            rIdx = skip(rIdx, link.centre, lr, reachPlusTravelled);
          if (rIdx === reachable.length) break;
          const shape: IReachable = reachable[rIdx]!;
          const { index, shape: s, related, fixed, box, carries }: IReachable =
            shape;
          if (related[p]) continue;
          const movement: number = travel.shapes[index]!;
          if (movement < Infinity) {
            const dx: number = lcx - s.centre.x;
            const dy: number = lcy - s.centre.y;
            const dz: number = lcz - s.centre.z;
            const largest: number = Math.max(
              Math.abs(dx),
              Math.abs(dy),
              Math.abs(dz),
            );
            const dist: number =
              largest > 0 && (largest < 2 ** -511 || largest > 2 ** 511)
                ? Math.hypot(dx, dy, dz)
                : Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (
              Number.isFinite(dist) &&
              dist - lr - s.radius >= reachPlusTravelled + movement
            )
              continue;
          }
          if (!initial) {
            initial = true;
            for (const probe of linkProbes) {
              const [pt, r]: readonly [IAutoMovieVector3, number] = fromProbes[probe]!;
              if (pt.x - r < startMinX) startMinX = pt.x - r;
              if (pt.y - r < startMinY) startMinY = pt.y - r;
              if (pt.z - r < startMinZ) startMinZ = pt.z - r;
              if (pt.x + r > startMaxX) startMaxX = pt.x + r;
              if (pt.y + r > startMaxY) startMaxY = pt.y + r;
              if (pt.z + r > startMaxZ) startMaxZ = pt.z + r;
            }
          }
          if (fixed) {
            if (swept === undefined) {
              let minX: number = startMinX;
              let minY: number = startMinY;
              let minZ: number = startMinZ;
              let maxX: number = startMaxX;
              let maxY: number = startMaxY;
              let maxZ: number = startMaxZ;
              for (let i: number = 1; i < frameCount; ++i) {
                const arm: IAutoMovieMotionHumanArmGeometry.IPlaced =
                  placed[frames[i]!]!;
                const armProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
                  arm.probes;
                const pointOf: ReturnType<
                  typeof prepareHumanArmSweepHalfStepPoint
                > = points[i]!;
                for (let pi: number = 0; pi < linkProbeCount; ++pi) {
                  const probe: number = linkProbes[pi]!;
                  const known: readonly [IAutoMovieVector3, number] | undefined =
                    armProbes[probe];
                  const pt: IAutoMovieVector3 =
                    known !== undefined ? known[0] : pointOf(arm, probe);
                  const r: number = fromProbes[probe]![1];
                  const pMinX: number = pt.x - r;
                  const pMinY: number = pt.y - r;
                  const pMinZ: number = pt.z - r;
                  const pMaxX: number = pt.x + r;
                  const pMaxY: number = pt.y + r;
                  const pMaxZ: number = pt.z + r;
                  if (pMinX < minX) minX = pMinX;
                  if (pMinY < minY) minY = pMinY;
                  if (pMinZ < minZ) minZ = pMinZ;
                  if (pMaxX > maxX) maxX = pMaxX;
                  if (pMaxY > maxY) maxY = pMaxY;
                  if (pMaxZ > maxZ) maxZ = pMaxZ;
                }
              }
              swept = {
                min: { x: minX, y: minY, z: minZ },
                max: { x: maxX, y: maxY, z: maxZ },
              };
            }
            // The sphere scan already visits each eligible shape once.
            // Apply the padded six-axis test only to its survivors.
            if (humanArmTrajectoryBoxGap(box, swept) <= 0)
              closeForPart.push(shape);
            continue;
          }
          // Moving shape: sweep probes in this shape's frame without allocating
          // per-probe vectors or relative-place wrappers.
          const kinds: Uint8Array = carryKindsList[rIdx]!;
          const scalars: Float64Array = carryScalarsList[rIdx]!;
          const tMinX: number = box.min.x;
          const tMinY: number = box.min.y;
          const tMinZ: number = box.min.z;
          const tMaxX: number = box.max.x;
          const tMaxY: number = box.max.y;
          const tMaxZ: number = box.max.z;
          let minX: number = startMinX;
          let minY: number = startMinY;
          let minZ: number = startMinZ;
          let maxX: number = startMaxX;
          let maxY: number = startMaxY;
          let maxZ: number = startMaxZ;
          let overlaps: boolean = false;
          // Check the initial box, then each extension through the last frame.
          for (let i: number = 1;; ++i) {
            const gap: number = Math.max(
              isHumanArmTrajectoryBoxSeparated(minX, tMaxX),
              isHumanArmTrajectoryBoxSeparated(tMinX, maxX),
              isHumanArmTrajectoryBoxSeparated(minY, tMaxY),
              isHumanArmTrajectoryBoxSeparated(tMinY, maxY),
              isHumanArmTrajectoryBoxSeparated(minZ, tMaxZ),
              isHumanArmTrajectoryBoxSeparated(tMinZ, maxZ),
            );
            if (gap <= 0) {
              overlaps = true;
              break;
            }
            if (i === frameCount) break;
            const arm: IAutoMovieMotionHumanArmGeometry.IPlaced =
              placed[frames[i]!]!;
            const armProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
              arm.probes;
            const pointOf: ReturnType<
              typeof prepareHumanArmSweepHalfStepPoint
            > = points[i]!;
            const isCarried: boolean = kinds[i] === 1;
            const o: number = i * 10;
            const nowX: number = isCarried ? scalars[o]! : 0;
            const nowY: number = isCarried ? scalars[o + 1]! : 0;
            const nowZ: number = isCarried ? scalars[o + 2]! : 0;
            const nextX: number = isCarried ? scalars[o + 3]! : 0;
            const nextY: number = isCarried ? scalars[o + 4]! : 0;
            const nextZ: number = isCarried ? scalars[o + 5]! : 0;
            const qx: number = isCarried ? scalars[o + 6]! : 0;
            const qy: number = isCarried ? scalars[o + 7]! : 0;
            const qz: number = isCarried ? scalars[o + 8]! : 0;
            const qw: number = isCarried ? scalars[o + 9]! : 1;
            for (let pi: number = 0; pi < linkProbeCount; ++pi) {
              const probe: number = linkProbes[pi]!;
              const known: readonly [IAutoMovieVector3, number] | undefined =
                armProbes[probe];
              const pt: IAutoMovieVector3 =
                known !== undefined ? known[0] : pointOf(arm, probe);
              let cx: number = pt.x;
              let cy: number = pt.y;
              let cz: number = pt.z;
              if (isCarried) {
                const vx: number = cx - nextX;
                const vy: number = cy - nextY;
                const vz: number = cz - nextZ;
                const tx: number = 2 * (qy * vz - qz * vy);
                const ty: number = 2 * (qz * vx - qx * vz);
                const tz: number = 2 * (qx * vy - qy * vx);
                const rx: number = vx + qw * tx + (qy * tz - qz * ty);
                const ry: number = vy + qw * ty + (qz * tx - qx * tz);
                const rz: number = vz + qw * tz + (qx * ty - qy * tx);
                if (
                  Math.abs(rx) < Infinity &&
                  Math.abs(ry) < Infinity &&
                  Math.abs(rz) < Infinity
                ) {
                  cx = nowX + rx;
                  cy = nowY + ry;
                  cz = nowZ + rz;
                } else {
                  const fallback: IAutoMovieVector3 = carries[i]!(pt).point;
                  cx = fallback.x;
                  cy = fallback.y;
                  cz = fallback.z;
                }
              }
              const r: number = fromProbes[probe]![1];
              const pMinX: number = cx - r;
              const pMinY: number = cy - r;
              const pMinZ: number = cz - r;
              const pMaxX: number = cx + r;
              const pMaxY: number = cy + r;
              const pMaxZ: number = cz + r;
              if (pMinX < minX) minX = pMinX;
              if (pMinY < minY) minY = pMinY;
              if (pMinZ < minZ) minZ = pMinZ;
              if (pMaxX > maxX) maxX = pMaxX;
              if (pMaxY > maxY) maxY = pMaxY;
              if (pMaxZ > maxZ) maxZ = pMaxZ;
            }
          }
          if (overlaps) closeForPart.push(shape);
        }
        if (closeForPart.length === 0) continue;
        type Solids = AutoMovieCorePhysicsGjkTypes.ISolid[];
        let steps: (Solids | undefined)[] | undefined;
        let uniform: boolean = true;
        // All fixed obstacles use the same identity carries. The hull and
        // travel belong to this link at this iterate. A clearance and its
        // last certified frame still belong to one obstacle alone.
        type Hull = ReturnType<typeof castHumanArmLink>;
        let whole: Hull | undefined;
        let adjacent: Hull[] | undefined;
        type Bound = ReturnType<typeof prepareHumanArmSweepBound> | null;
        let stationaryBound: Bound;
        for (const shape of closeForPart) {
          // A declared rest touches its shape by design: no cast certifies it,
          // and its probes are read on every step.
          const rested: boolean = c.rested(
            a,
            k,
            link.probes[0]!,
            shape.shape.bone,
          );
          const casts: boolean = !rested && link.solids.length !== 0;
          // Only the current part survives this loop. Keep its vertices
          // in frame order, without a sparse table of other parts.
          if (casts && steps === undefined) {
            stepColliders ??= new Array(frameCount);
            const part: number = link.part;
            const first: Solids = link.solids;
            steps = new Array(frameCount);
            steps[0] = first;
            for (let i: number = 1; i < frameCount; ++i) {
              const at: number = frames[i]!;
              const st: IFrameSweepStatic = frameStatics[i]!;
              const indices: readonly number[] | undefined =
                st.partShapeIndices[part];
              if (indices === undefined || indices.length !== first.length) {
                uniform = false;
                break;
              }
              const col: IPlacedHumanArmColliders = (stepColliders[i] ??=
                colliders?.(at) ?? st.placeColliders(placed[at]!));
              const list: AutoMovieCorePhysicsGjkTypes.ISolid[] = new Array(
                indices.length,
              );
              for (let j: number = 0; j < indices.length; ++j) {
                const next: AutoMovieCorePhysicsGjkTypes.ISolid = col.solid(
                  indices[j]!,
                );
                list[j] = next;
                if (next.points.length !== first[j]!.points.length ||
                    next.radius !== first[j]!.radius) {
                  uniform = false;
                  break;
                }
              }
              if (!uniform) break;
              steps[i] = list;
            }
          }
          // A partial hull cannot certify even an adjacent step. In
          // particular a missing starting solid would yield an empty cast.
          const solid: AutoMovieCorePhysicsGjkTypes.ISolid | undefined =
            casts && uniform ? shape.fixedSolid() : undefined;

          let interval: Hull | undefined;
          // Certified clearance in metres, or negative infinity without a cast.
          function certified(from: number, through: number): number {
            if (solid === undefined) return -Infinity;
            const full: boolean = from === 0 && through === frameCount - 1;
            let hull: Hull | undefined;
            if (shape.fixed) hull = full ? whole : adjacent?.[from];
            if (hull === undefined) {
              hull = castHumanArmLink(
                shape.fixed ? undefined : shape.carries, steps!, from, through,
                full ? undefined : interval,
              );
              if (shape.fixed) {
                if (full) whole = hull;
                else {
                  adjacent ??= [];
                  adjacent[from] = hull;
                }
              }
            }
            if (full) interval = hull;
            return certify[p]!(hull, solid, 0);
          }
          if (frames.length > 2 && certified(0, frames.length - 1) > 0)
            continue;

          // Conservative advancement (Mirtich 1996, ch. 3). The distance
          // between the cast hull and a convex shape changes by at most the
          // travel of the hull points since the last certified endpoint.
          let bound: Bound = shape.fixed ? stationaryBound : undefined;
          let travelled: number | undefined;
          let margin: number = 0;
          for (let i: number = 0; i + 1 < frames.length; ++i) {
            if (margin > 0) {
              // No travel query is possible before the first certificate.
              if (bound === undefined) {
                bound = interval !== undefined
                  ? (prepareHumanArmSweepBound(clock, interval) ?? null) : null;
                if (shape.fixed) stationaryBound = bound;
              }
              travelled = bound?.(i, travelled);
              if (travelled !== undefined && margin > travelled) continue;
              // Further travel cannot restore an exhausted certificate.
              margin = 0;
            }
            const clearance: number =
              solid === undefined ? -Infinity : certified(i, i + 1);
            if (clearance > 0) {
              // This cast covers i + 1. Charge only travel beyond it.
              travelled = undefined;
              margin = clearance;
              continue;
            }
            // A single failed cast only needs its own chord. Keep the
            // fixed shape reader and reuse the two frame probe readers.
            shape.exact ??= prepareHumanArmTrajectoryDeepestStep(
              c, a, k, shape.index, refuseAboveMm,
            );
            shape.steps ??= [];
            const check: ReturnType<typeof shape.exact> = shape.steps[i] ??=
              shape.exact(
                frames[i]!, frames[i + 1]!,
                shape.carries[i]!, shape.carries[i + 1]!,
                points[i]!, points[i + 1]!,
              );
            const sweep: IHumanArmTrajectorySweepSwept | undefined = check(
              placed,
              link,
            );
            if (sweep === undefined) continue;
            out.push(sweep);
            if (refuseAboveMm !== undefined) return out;
          }
        }
      }
      return out;
    };
  };
}
