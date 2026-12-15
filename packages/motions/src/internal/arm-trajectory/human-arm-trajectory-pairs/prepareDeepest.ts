import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  type IPlacedHumanArmColliders,
} from "../../arm-shape/HumanArmShapes";
import { prepareHumanArmShapeBoxDistance } from "../../arm-shape/prepareHumanArmShapeBoxDistance";
import { prepareHumanLinkCertificateCertify } from "../../limb-chain-placement/prepareHumanLinkCertificateCertify";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import { humanArmTrajectoryBoxGap } from "../clearance/humanArmTrajectoryBoxGap";
import { humanArmTrajectoryProbeBox } from "../clearance/humanArmTrajectoryProbeBox";
import { humanArmTrajectoryShapeBox } from "../clearance/humanArmTrajectoryShapeBox";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareExact as humanArmTrajectoryOverlapPrepareExact } from "../human-arm-trajectory-overlap/prepareExact";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type { HumanArmLinkStations } from "../kinematics/HumanArmLinkStations";
import type { IHumanArmTrajectoryLinksLink } from "../kinematics/IHumanArmTrajectoryLinksLink";
import { prepareHumanArmShapeSkip } from "../kinematics/prepareHumanArmShapeSkip";
import { prepareHumanArmTrajectoryLinks } from "../kinematics/prepareHumanArmTrajectoryLinks";
import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import { readHumanArmExcessBucket } from "../solver/readHumanArmExcessBucket";
import type { INear } from "./INear";
import type { IPair as IHumanArmTrajectoryPairsPair } from "./IPair";
import { note } from "./note";
import { noteExact } from "./noteExact";

/*
 * What the arm trajectory reads at one waypoint (`HumanArmTrajectoryModel`):
 * each segment's deepest collider probe against the body and another body, the
 * body's corners against the arm's own colliders (the audit reads every pair
 * both ways), each arm's against the other arm, each site's current placement,
 * and the small rotation readings the objective and its model share. The trajectory
 * between read waypoints is the sweeps' (`HumanArmTrajectorySweep`).
 */

/**
 * Prepare each segment's deepest probe against each shape near a waypoint.
 *
 * These are the tangle audit's pairs, by the probe's audit part and the
 * shape; a pair the audit does not read (one part, or two sharing a joint) is
 * left out. Each part is read against a shape first as one link pair
 * (`HumanArmTrajectoryLinks`, `HumanAuditModel.certify`), with separated
 * boxes certifying clearance before GJK. A pair clear by more than the cut
 * stays unread with that bound. The rest are read probe by probe, each
 * bounded first by the shape's bounding sphere and the hull's box and read
 * exactly only where the bounds cannot settle it (branch and bound). This is
 * TrajOpt's per-timestep contact at the waypoint; the sweeps
 * (`HumanArmTrajectorySweep.links`) read between waypoints.
 *
 * @param c The context.
 * @param a The arm.
 * @param cut How far short of its bound a pair may be left unread,
 *   millimetres (`CUT` where the reading's users need no more; negative, how
 *   little past it, for a reader that refuses only past a slack); every pair
 *   in reach is read when absent.
 * @returns The preparation by the waypoint, whose reader gives the pairs by
 *   part and shape at the arm placed there. Its `stop` is a predicate on an
 *   established depth that can only stay true as the pair grows deeper, for
 *   a reader that needs one rejecting witness, and the pairs run through the
 *   first such witness if any; its `excess` receives every bound the reading
 *   settles a probe by (`IHumanArmExcess`), complete where `stop` never
 *   fires.
 * @see https://doi.org/10.1177/0278364914528132
 */
export function prepareDeepest(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  cut: number = Infinity,
  only?: readonly number[],
): (
  k: number,
) => (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  stop?: (short: number) => boolean,
  excess?: IHumanArmExcess,
  colliders?: IPlacedHumanArmColliders,
  stations?: HumanArmLinkStations,
) => IHumanArmTrajectoryPairsPair[] {
  const floor: number = cut / 1000;
  const certifies: boolean = floor < Infinity;
  const upper: number = readHumanArmExcessBucket(a, "upper");
  const lower: number = readHumanArmExcessBucket(a, "lower");
  const hand: number = readHumanArmExcessBucket(a, "hand");
  const certifyTable: Map<
    number,
    ReturnType<typeof prepareHumanLinkCertificateCertify>
  > = new Map();
  if (certifies) {
    certifyTable.set(0, prepareHumanLinkCertificateCertify(0));
    const tangleParts = c.setups[a]!.body.tangle.parts;
    for (let p: number = 0; p < tangleParts.length; ++p) {
      const offset: number = tangleParts[p]!.offset;
      if (!certifyTable.has(offset))
        certifyTable.set(offset, prepareHumanLinkCertificateCertify(offset));
    }
  }
  const certifierLookup: ReadonlyMap<
    number,
    ReturnType<typeof prepareHumanLinkCertificateCertify>
  > = certifyTable;
  const exactAt: (k: number) => (index: number) => boolean =
    humanArmTrajectoryOverlapPrepareExact(c, a);
  interface IFrameNear {
    readonly skip: ReturnType<typeof prepareHumanArmShapeSkip>;
    readonly reachable: readonly number[];
    readonly near: readonly INear[];
    readonly nearCx: Float64Array;
    readonly nearCy: Float64Array;
    readonly nearCz: Float64Array;
    readonly nearR: Float64Array;
  }
  // Precompute deduplicated link readers and near-shape tables once per unique
  // frame inside `prepareDeepest` for the requested waypoints; local dedup maps
  // are discarded before return.
  const linksByFrame: Map<
    IAutoMovieMotionHumanArmGeometry.IFrame,
    ReturnType<typeof prepareHumanArmTrajectoryLinks>
  > = new Map();
  const nearByFrame: Map<
    IAutoMovieMotionHumanArmGeometry.IFrame,
    IFrameNear
  > = new Map();
  const waypointCount: number = c.frames[a]!.length;
  const indices: readonly number[] =
    only ??
    Array.from({ length: waypointCount }, (_: unknown, i: number): number => i);
  const linksByWaypoint: (
    | ReturnType<typeof prepareHumanArmTrajectoryLinks>
    | undefined
  )[] = new Array(waypointCount);
  const nearByWaypoint: (IFrameNear | undefined)[] = new Array(waypointCount);
  for (let idx: number = 0; idx < indices.length; ++idx) {
    const k: number = indices[idx]!;
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
    let reader = linksByFrame.get(frame);
    if (reader === undefined) {
      reader =
        c.linksOf?.(a, frame) ?? prepareHumanArmTrajectoryLinks(c, a, k);
      linksByFrame.set(frame, reader);
    }
    linksByWaypoint[k] = reader;
    const reachableList: readonly number[] = c.reachable[a]![k]!;
    const cached: IFrameNear | undefined = nearByFrame.get(frame);
    if (cached !== undefined && cached.reachable === reachableList) {
      nearByWaypoint[k] = cached;
      continue;
    }
    const exact: (index: number) => boolean = exactAt(k);
    // External segments are read as solids by prepareEmbedded, including a
    // target the arm holds.
    const builtNear: readonly INear[] = reachableList.flatMap(
      (shape: number): INear[] => {
        if (exact(shape)) return [];
        const s: IAutoMovieMotionHumanArmGeometry.IShape =
          frame.shapes[shape]!;
        return [
          {
            index: shape,
            shape: s,
            bounds: certifies ? humanArmTrajectoryShapeBox(s) : undefined,
            solid: certifies ? c.fixedSolid(s) : undefined,
            query: c.gap(s),
          },
        ];
      },
    );
    const count: number = builtNear.length;
    const cx: Float64Array = new Float64Array(count);
    const cy: Float64Array = new Float64Array(count);
    const cz: Float64Array = new Float64Array(count);
    const rad: Float64Array = new Float64Array(count);
    for (let nIdx: number = 0; nIdx < count; ++nIdx) {
      const s: IAutoMovieMotionHumanArmGeometry.IShape =
        builtNear[nIdx]!.shape;
      cx[nIdx] = s.centre.x;
      cy[nIdx] = s.centre.y;
      cz[nIdx] = s.centre.z;
      rad[nIdx] = s.radius;
    }
    const built: IFrameNear = {
      skip: prepareHumanArmShapeSkip(builtNear),
      reachable: reachableList,
      near: builtNear,
      nearCx: cx,
      nearCy: cy,
      nearCz: cz,
      nearR: rad,
    };
    nearByFrame.set(frame, built);
    nearByWaypoint[k] = built;
  }
  return (
    k: number,
  ): ((
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    stop?: (short: number) => boolean,
    excess?: IHumanArmExcess,
    colliders?: IPlacedHumanArmColliders,
    stations?: HumanArmLinkStations,
  ) => IHumanArmTrajectoryPairsPair[]) => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
    const links: ReturnType<typeof prepareHumanArmTrajectoryLinks> =
      linksByWaypoint[k]!;
    const { near, nearCx, nearCy, nearCz, nearR, skip }: IFrameNear =
      nearByWaypoint[k]!;
    const nearCount: number = near.length;
    const maxZeroFloor: number = Math.max(0, floor);
    const negCut: number = -cut;
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      stop?: (short: number) => boolean,
      excess?: IHumanArmExcess,
      colliders?: IPlacedHumanArmColliders,
      stations?: HumanArmLinkStations,
    ): IHumanArmTrajectoryPairsPair[] => {
      const out: IHumanArmTrajectoryPairsPair[] = [];
      const placedProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
        placed.probes;
      const linkList: IHumanArmTrajectoryLinksLink[] = stations === undefined
        ? links(placed, colliders)
        : (stations[k] ??= links(placed, colliders));
      for (let lIdx: number = 0; lIdx < linkList.length; ++lIdx) {
        const link: IHumanArmTrajectoryLinksLink = linkList[lIdx]!;
        const bucket: number =
          link.owner === "upper"
            ? upper
            : link.owner === "lower"
              ? lower
              : hand;
        const relatedRow: readonly boolean[] | undefined =
          frame.related[link.part];
        const lcx: number = link.centre.x;
        const lcy: number = link.centre.y;
        const lcz: number = link.centre.z;
        const lr: number = link.radius;
        const linkProbes: readonly number[] = link.probes;
        const linkProbeCount: number = linkProbes.length;
        const firstProbe: number = linkProbes[0]!;
        const certifier:
          | ReturnType<typeof prepareHumanLinkCertificateCertify>
          | undefined = certifies
            ? certifierLookup.get(link.offset)
            : undefined;
        let probeBox: HumanArmTrajectoryBox | undefined;
        for (let nIdx: number = 0; nIdx < nearCount; ++nIdx) {
          // An excess reader records even the bounds of distant pairs.
          if (excess === undefined) {
            nIdx = skip(nIdx, link.centre, lr, HUMAN_ARM_TRAJECTORY_REACH);
            if (nIdx === nearCount) break;
          }
          const item: INear = near[nIdx]!;
          const s: IAutoMovieMotionHumanArmGeometry.IShape = item.shape;
          if (relatedRow?.[s.part] === true) continue;
          const shape: number = item.index;
          const scx: number = nearCx[nIdx]!;
          const scy: number = nearCy[nIdx]!;
          const scz: number = nearCz[nIdx]!;
          const sr: number = nearR[nIdx]!;

          // The part's screen: its probes' sphere against the shape's.
          const apart: number =
            distance3(lcx - scx, lcy - scy, lcz - scz) - lr - sr;
          if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
            note(excess, bucket, -1000 * apart);
            continue;
          }

          const rested: boolean = c.rested(a, k, firstProbe, s.bone);

          // The link pair's certificate: every allowance is no more than zero,
          // so a sphere or box bound past the cut leaves every probe beyond it.
          const bounds: HumanArmTrajectoryBox | undefined = item.bounds;
          if (bounds !== undefined && !rested) {
            if (apart > floor) {
              const short: number = -1000 * apart;
              out.push({
                probe: firstProbe,
                shape,
                short,
                rested: false,
              });
              note(excess, bucket, short);
              if (stop?.(short)) return out;
              continue;
            }
            const gap: number = humanArmTrajectoryBoxGap(
              (probeBox ??= humanArmTrajectoryProbeBox(placed, linkProbes)),
              bounds,
            );
            const solid: INear["solid"] = item.solid;
            let least: number;
            if (gap > maxZeroFloor) least = gap;
            else if (solid === undefined || certifier === undefined)
              least = -Infinity;
            else {
              const solids = link.solids;
              least =
                solids.length === 0
                  ? -Infinity
                  : certifier(solids, solid(), floor);
            }
            if (least > floor) {
              const short: number = -1000 * least;
              out.push({
                probe: firstProbe,
                shape,
                short,
                rested: false,
              });
              note(excess, bucket, -1000 * Math.max(least, apart));
              if (stop?.(short)) return out;
              continue;
            }
          }
          // The pair's deepest probe so far, the last of `out` once there is one.
          let box: ((p: IAutoMovieVector3) => number) | undefined = item.box;
          const query: INear["query"] = item.query;
          let known: IHumanArmTrajectoryPairsPair | undefined;
          for (let pIdx: number = 0; pIdx < linkProbeCount; ++pIdx) {
            const probe: number = linkProbes[pIdx]!;
            const entry: readonly [IAutoMovieVector3, number] =
              placedProbes[probe]!;
            const p: IAutoMovieVector3 = entry[0];
            const r: number = entry[1];
            const allowance: number = c.allowed(a, k, probe, shape);

            // Two closed-form lower bounds on the probe's distance to the
            // shape, the tighter kept: the shape's bounding sphere first, then
            // the hull's box only if the sphere alone did not prune the probe.
            const sphereDist: number =
              distance3(p.x - scx, p.y - scy, p.z - scz) - sr;
            const sphereBound: number = 1000 * (allowance - (sphereDist - r));
            if (known !== undefined && sphereBound <= known.short) continue;
            if (sphereBound < negCut && !rested) {
              note(excess, bucket, sphereBound);
              if (known === undefined) {
                known = { probe, shape, short: sphereBound, rested: false };
                out.push(known);
                if (stop?.(sphereBound)) return out;
              }
              continue;
            }
            if (box === undefined) {
              box = prepareHumanArmShapeBoxDistance(s);
              item.box = box;
            }
            const bound: number =
              1000 * (allowance - (Math.max(sphereDist, box(p)) - r));
            if (known !== undefined && bound <= known.short) continue;
            if (bound < negCut && !rested) {
              note(excess, bucket, bound);
              if (known === undefined) {
                known = { probe, shape, short: bound, rested: false };
                out.push(known);
                if (stop?.(bound)) return out;
              }
              continue;
            }
            const gap: number = query(p, p) - r;
            const short: number = 1000 * (allowance - gap);
            noteExact(excess, bucket, short, gap);
            if (known === undefined || short > known.short) {
              if (known !== undefined) out.pop();
              known = { probe, shape, short, rested };
              out.push(known);
              if (stop?.(short)) return out;
            }
          }
        }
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
