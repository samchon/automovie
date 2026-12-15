import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePlacedHumanArmColliders,
  readHumanArmShapeSegment,
  type IPlacedHumanArmColliders,
} from "../../arm-shape/HumanArmShapes";
import { prepareHumanArmShapeBoxDistance } from "../../arm-shape/prepareHumanArmShapeBoxDistance";
import { prepareHumanLinkCertificateCertify } from "../../limb-chain-placement/prepareHumanLinkCertificateCertify";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import { HumanArmTrajectoryShapeOwners } from "../clearance/HumanArmTrajectoryShapeOwners";
import { humanArmTrajectoryBoxGap } from "../clearance/humanArmTrajectoryBoxGap";
import { humanArmTrajectoryProbeBox } from "../clearance/humanArmTrajectoryProbeBox";
import { humanArmTrajectoryShapeBox } from "../clearance/humanArmTrajectoryShapeBox";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { Segment as HumanArmTrajectoryModelSegment } from "../human-arm-trajectory-model/Segment";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type { HumanArmLinkStations } from "../kinematics/HumanArmLinkStations";
import { prepareHumanArmTrajectoryLinks } from "../kinematics/prepareHumanArmTrajectoryLinks";
import { HUMAN_ARM_EXCESS_CROSSING } from "../solver/HUMAN_ARM_EXCESS_CROSSING";
import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import type { ICrossing as IHumanArmTrajectoryOverlapCrossing } from "./ICrossing";
import type { ICrossingArm } from "./ICrossingArm";
import { OWNERS } from "./OWNERS";
import { boundsOf } from "./boundsOf";
import { indexOf } from "./indexOf";
import { keep } from "./keep";
import { note } from "./note";
import { noteExact } from "./noteExact";
import { partOf } from "./partOf";
import { prepareCentres } from "./prepareCentres";

/**
 * Each arm's deepest collider probe against each of the other arm's collider
 * shapes at a waypoint, by the probe's segment and the shape.
 *
 * Each audit part of an arm is read against a shape of the other first as one
 * link pair (`HumanAuditModel.certify`), with a box check before GJK.
 * A pair certified clear past the cut
 * is left unread with that bound, and the pairs left are read probe by probe,
 * each bounded first as `HumanArmTrajectoryPairs.deepest` bounds its probes.
 * Parameter c: The context.
 * Parameter cut: How far short of its bound a pair may be left unread,
 * millimetres (`HumanArmTrajectoryPairs.CUT` where the reading's users need
 * no more); every pair in reach is read when absent.
 * Returns: The preparation by the waypoint, whose reader gives the pairs by
 * arm, segment and shape at the two arms placed there. Its `excess` receives
 * every bound the reading settles a probe by (`IHumanArmExcess`).
 */
export function prepareCrossing(
  c: IHumanArmTrajectoryModelContext,
  cut: number = Infinity,
  only?: readonly number[],
): (
  k: number,
) => (
  first: IAutoMovieMotionHumanArmGeometry.IPlaced,
  second: IAutoMovieMotionHumanArmGeometry.IPlaced,
  excess?: IHumanArmExcess,
  colliders?: readonly IPlacedHumanArmColliders[],
  stations?: readonly HumanArmLinkStations[],
) => IHumanArmTrajectoryOverlapCrossing[] {
  const floor: number = cut / 1000;
  const certifies: boolean = floor < Infinity;
  const maxZeroFloor: number = Math.max(0, floor);
  // Precompute all certifiers and deduplicated per-frame arm readers once
  // inside `prepareCrossing`; local dedup tables are discarded before return.
  const certifiers: Map<
    number,
    ReturnType<typeof prepareHumanLinkCertificateCertify>
  > = new Map();
  if (certifies) {
    certifiers.set(0, prepareHumanLinkCertificateCertify(0));
    for (let a: number = 0; a < 2; ++a) {
      const tangleParts = c.setups[a]!.body.tangle.parts;
      for (let p: number = 0; p < tangleParts.length; ++p) {
        const offset: number = tangleParts[p]!.offset;
        if (!certifiers.has(offset))
          certifiers.set(offset, prepareHumanLinkCertificateCertify(offset));
      }
    }
  }
  const armsByFrames: Map<
    IAutoMovieMotionHumanArmGeometry.IFrame,
    Map<IAutoMovieMotionHumanArmGeometry.IFrame, readonly ICrossingArm[]>
  > = new Map();
  const waypointCount: number = c.times.length;
  const indices: readonly number[] =
    only ??
    Array.from({ length: waypointCount }, (_: unknown, i: number): number => i);
  const armsByWaypoint: (readonly ICrossingArm[] | undefined)[] = new Array(
    waypointCount,
  );
  for (let idx: number = 0; idx < indices.length; ++idx) {
    const k: number = indices[idx]!;
    const frame0: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[0]![k]!;
    const frame1: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[1]![k]!;
    let innerMap = armsByFrames.get(frame0);
    if (innerMap === undefined) {
      innerMap = new Map();
      armsByFrames.set(frame0, innerMap);
    }
    let built: readonly ICrossingArm[] | undefined = innerMap.get(frame1);
    if (built === undefined) {
      built = [0, 1].map((a: number): ICrossingArm => {
        const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
          a === 0 ? frame0 : frame1;
        const other: IAutoMovieMotionHumanArmGeometry.IFrame =
          a === 0 ? frame1 : frame0;
        return {
          frame,
          place:
            c.placeColliders?.(other) ?? preparePlacedHumanArmColliders(other),
          owners: HumanArmTrajectoryShapeOwners(other.colliders),
          bounds: boundsOf(frame),
          centres: prepareCentres(frame),
          links:
            c.linksOf?.(a, frame) ?? prepareHumanArmTrajectoryLinks(c, a, k),
        };
      });
      innerMap.set(frame1, built);
    }
    armsByWaypoint[k] = built;
  }
  const certifierTable: ReadonlyMap<
    number,
    ReturnType<typeof prepareHumanLinkCertificateCertify>
  > = certifiers;
  function certifierFor(
    offset: number,
  ): ReturnType<typeof prepareHumanLinkCertificateCertify> | undefined {
    return certifierTable.get(offset);
  }
  return (
    k: number,
  ): ((
    first: IAutoMovieMotionHumanArmGeometry.IPlaced,
    second: IAutoMovieMotionHumanArmGeometry.IPlaced,
    excess?: IHumanArmExcess,
    colliders?: readonly IPlacedHumanArmColliders[],
    stations?: readonly HumanArmLinkStations[],
  ) => IHumanArmTrajectoryOverlapCrossing[]) => {
    const arms: readonly ICrossingArm[] = armsByWaypoint[k]!;
    return (
      first: IAutoMovieMotionHumanArmGeometry.IPlaced,
      second: IAutoMovieMotionHumanArmGeometry.IPlaced,
      excess?: IHumanArmExcess,
      colliders?: readonly IPlacedHumanArmColliders[],
      stations?: readonly HumanArmLinkStations[],
    ): IHumanArmTrajectoryOverlapCrossing[] => {
      const out: IHumanArmTrajectoryOverlapCrossing[] = [];
      const placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[] = [
        first,
        second,
      ];
      for (let a: number = 0; a < 2; ++a) {
        const arm: ICrossingArm = arms[a]!;
        const { frame, owners }: ICrossingArm = arm;
        const other: IPlacedHumanArmColliders =
          colliders?.[1 - a] ?? arm.place(placed[1 - a]!);
        const theirs: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
          other.shapes;
        const theirCount: number = theirs.length;
        if (theirCount === 0) continue;
        const own: IAutoMovieMotionHumanArmGeometry.IPlaced = placed[a]!;

        // Each segment's sphere is screened against each shape before its
        // probes: how far it stands from each shape's.
        const ownCentres: readonly IAutoMovieVector3[] = arm.centres(own);
        const ownerCount: number = ownCentres.length;
        const spaced: Float64Array = new Float64Array(ownerCount * theirCount);
        let inReach: boolean = false;
        for (let o: number = 0; o < ownerCount; ++o) {
          const centre: IAutoMovieVector3 = ownCentres[o]!;
          const ocx: number = centre.x;
          const ocy: number = centre.y;
          const ocz: number = centre.z;
          const oRad: number = arm.bounds[o]!.radius;
          const baseIdx: number = o * theirCount;
          for (let i: number = 0; i < theirCount; ++i) {
            const shape: IAutoMovieMotionHumanArmGeometry.IShape = theirs[i]!;
            const sc: IAutoMovieVector3 = shape.centre;
            const gap: number =
              distance3(ocx - sc.x, ocy - sc.y, ocz - sc.z) -
              shape.radius -
              oRad;
            spaced[baseIdx + i] = gap;
            if (gap < HUMAN_ARM_TRAJECTORY_REACH) inReach = true;
          }
        }
        // The margin belongs only to segments that have links. With no
        // margin requested a separated arm needs no link placements.
        if (!inReach && excess === undefined) continue;
        const bounds: (HumanArmTrajectoryBox | undefined)[] = new Array(
          theirCount,
        );
        const boxes: (((point: IAutoMovieVector3) => number) | undefined)[] =
          new Array(theirCount);
        // Where each segment's pair with each shape lies in `out`, -1 for
        // none yet.
        const places: readonly number[][] = OWNERS.map((): number[] =>
          new Array<number>(theirCount).fill(-1),
        );
        const links: ReturnType<typeof arm.links> =
          stations?.[a]?.[k] ?? arm.links(own, colliders?.[a]);
        for (let li: number = 0; li < links.length; ++li) {
          const link = links[li]!;
          let probeBox: HumanArmTrajectoryBox | undefined;
          const l: number = indexOf(link.owner);
          const baseIdx: number = l * theirCount;
          const segment: HumanArmTrajectoryModelSegment =
            readHumanArmShapeSegment(frame, link.probes[0]!);
          const row: number[] =
            places[
              segment === "upperArm" ? 0 : segment === "lowerArm" ? 1 : 2
            ]!;
          const certifyLink = certifies ? certifierFor(link.offset) : undefined;
          const lcx: number = link.centre.x;
          const lcy: number = link.centre.y;
          const lcz: number = link.centre.z;
          const lr: number = link.radius;
          for (let i: number = 0; i < theirCount; ++i) {
            const shape: IAutoMovieMotionHumanArmGeometry.IShape = theirs[i]!;
            if (!(spaced[baseIdx + i]! < HUMAN_ARM_TRAJECTORY_REACH)) {
              if (excess !== undefined)
                note(
                  excess,
                  HUMAN_ARM_EXCESS_CROSSING,
                  -1000 * spaced[baseIdx + i]!,
                );
              continue;
            }
            // The two arms' segments on one grasped object meet by design
            // on the hold, and keep that depth only by the reach's share
            // as the hands close on it and part from it.
            const grip: number | undefined = c.grasped(
              a,
              k,
              segment,
              partOf(owners[i]!),
              i,
            );
            const rested: boolean = c.rested(a, k, link.probes[0]!, shape.bone);

            // The link pair's certificate: every allowance is no more than
            // zero, so a sphere or box bound past the cut leaves every probe beyond it.
            if (certifies && !rested) {
              const linkApart: number =
                distance3(
                  lcx - shape.centre.x,
                  lcy - shape.centre.y,
                  lcz - shape.centre.z,
                ) -
                lr -
                shape.radius;
              if (linkApart > floor) {
                if (row[i]! < 0)
                  keep(out, row, i, {
                    a,
                    probe: link.probes[0]!,
                    shape,
                    owner: owners[i]!,
                    bone: shape.bone,
                    short: -1000 * linkApart,
                    rested: false,
                  });
                if (excess !== undefined)
                  note(
                    excess,
                    HUMAN_ARM_EXCESS_CROSSING,
                    -1000 * Math.max(linkApart, spaced[baseIdx + i]!),
                  );
                continue;
              }
              const gap: number = humanArmTrajectoryBoxGap(
                (probeBox ??= humanArmTrajectoryProbeBox(own, link.probes)),
                (bounds[i] ??= humanArmTrajectoryShapeBox(shape)),
              );
              let least: number;
              if (gap > maxZeroFloor) least = gap;
              else if (certifyLink === undefined) least = -Infinity;
              else {
                const solids = link.solids;
                least =
                  solids.length === 0
                    ? -Infinity
                    : certifyLink(solids, other.solid(i), floor);
              }
              if (least > floor) {
                if (row[i]! < 0)
                  keep(out, row, i, {
                    a,
                    probe: link.probes[0]!,
                    shape,
                    owner: owners[i]!,
                    bone: shape.bone,
                    short: -1000 * least,
                    rested: false,
                  });
                if (excess !== undefined)
                  note(
                    excess,
                    HUMAN_ARM_EXCESS_CROSSING,
                    -1000 * Math.max(least, spaced[baseIdx + i]!),
                  );
                continue;
              }
            }
            const sc: IAutoMovieVector3 = shape.centre;
            const scx: number = sc.x;
            const scy: number = sc.y;
            const scz: number = sc.z;
            const sRad: number = shape.radius;
            let shapeBox: ((point: IAutoMovieVector3) => number) | undefined =
              boxes[i];
            const linkProbes: readonly number[] = link.probes;
            for (let pi: number = 0; pi < linkProbes.length; ++pi) {
              const probe: number = linkProbes[pi]!;
              const [p, r]: readonly [IAutoMovieVector3, number] =
                own.probes[probe]!;
              const apart: number =
                distance3(p.x - scx, p.y - scy, p.z - scz) - sRad - r;
              if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
                if (excess !== undefined)
                  note(excess, HUMAN_ARM_EXCESS_CROSSING, -1000 * apart);
                continue;
              }
              const known: IHumanArmTrajectoryOverlapCrossing | undefined =
                out[row[i]!];
              const allowance: number =
                c.between(a, k, probe, i) - (grip ?? 0);

              // Bounded as `deepest`: the bounding sphere and the hull's
              // box bound the distance from below, and a probe they show
              // no deeper than the pair's deepest so far is not read
              // exactly.
              shapeBox ??= boxes[i] = prepareHumanArmShapeBoxDistance(shape);
              const bound: number =
                1000 * (allowance - Math.max(apart, shapeBox(p) - r));
              if (known !== undefined && bound <= known.short) continue;
              if (bound < -cut && !rested) {
                if (excess !== undefined)
                  note(excess, HUMAN_ARM_EXCESS_CROSSING, bound);
                if (known === undefined)
                  keep(out, row, i, {
                    a,
                    probe,
                    shape,
                    owner: owners[i]!,
                    bone: shape.bone,
                    short: bound,
                    rested: false,
                  });
                continue;
              }
              const distance: number = other.distance(i)(p, p);
              const short: number = 1000 * (allowance - (distance - r));
              if (excess !== undefined)
                noteExact(
                  excess,
                  HUMAN_ARM_EXCESS_CROSSING,
                  short,
                  distance - r,
                );
              if (known === undefined || short > known.short)
                keep(out, row, i, {
                  a,
                  probe,
                  shape,
                  owner: owners[i]!,
                  bone: shape.bone,
                  short,
                  rested,
                });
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
