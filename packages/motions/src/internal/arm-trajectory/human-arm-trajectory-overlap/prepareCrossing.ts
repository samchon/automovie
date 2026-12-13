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
): (
  k: number,
) => (
  first: IAutoMovieMotionHumanArmGeometry.IPlaced,
  second: IAutoMovieMotionHumanArmGeometry.IPlaced,
  excess?: IHumanArmExcess,
  colliders?: readonly IPlacedHumanArmColliders[],
) => IHumanArmTrajectoryOverlapCrossing[] {
  const floor: number = cut / 1000;
  const certifies: boolean = floor < Infinity;
  return (
    k: number,
  ): ((
    first: IAutoMovieMotionHumanArmGeometry.IPlaced,
    second: IAutoMovieMotionHumanArmGeometry.IPlaced,
    excess?: IHumanArmExcess,
    colliders?: readonly IPlacedHumanArmColliders[],
  ) => IHumanArmTrajectoryOverlapCrossing[]) => {
    const arms: readonly ICrossingArm[] = [0, 1].map(
      (a: number): ICrossingArm => {
        const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
          c.frames[a]![k]!;
        const other: IAutoMovieMotionHumanArmGeometry.IFrame =
          c.frames[1 - a]![k]!;
        return {
          frame,
          place: preparePlacedHumanArmColliders(other),
          owners: HumanArmTrajectoryShapeOwners(other.colliders),
          bounds: boundsOf(frame),
          centres: prepareCentres(frame),
          links: prepareHumanArmTrajectoryLinks(c, a, k),
        };
      },
    );
    const certifiers: Map<
      number,
      ReturnType<typeof prepareHumanLinkCertificateCertify>
    > = new Map();
    function certifierFor(
      offset: number,
    ): ReturnType<typeof prepareHumanLinkCertificateCertify> {
      let reader:
        | ReturnType<typeof prepareHumanLinkCertificateCertify>
        | undefined = certifiers.get(offset);
      if (reader === undefined) {
        reader = prepareHumanLinkCertificateCertify(offset);
        certifiers.set(offset, reader);
      }
      return reader;
    }
    return (
      first: IAutoMovieMotionHumanArmGeometry.IPlaced,
      second: IAutoMovieMotionHumanArmGeometry.IPlaced,
      excess?: IHumanArmExcess,
      colliders?: readonly IPlacedHumanArmColliders[],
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
        const own: IAutoMovieMotionHumanArmGeometry.IPlaced = placed[a]!;

        // Each segment's sphere is screened against each shape before its
        // probes: how far it stands from each shape's.
        const ownCentres: readonly IAutoMovieVector3[] = arm.centres(own);
        const ownerCount: number = ownCentres.length;
        const spaced: Float64Array = new Float64Array(ownerCount * theirCount);
        const screened: Uint8Array = new Uint8Array(ownerCount * theirCount);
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
              Math.hypot(ocx - sc.x, ocy - sc.y, ocz - sc.z) -
              shape.radius -
              oRad;
            spaced[baseIdx + i] = gap;
            if (gap < HUMAN_ARM_TRAJECTORY_REACH) screened[baseIdx + i] = 1;
          }
        }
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
        const links = arm.links(own, colliders?.[a]);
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
          const certifyLink =
            certifies && link.solids.length !== 0
              ? certifierFor(link.offset)
              : undefined;
          for (let i: number = 0; i < theirCount; ++i) {
            const shape: IAutoMovieMotionHumanArmGeometry.IShape = theirs[i]!;
            if (screened[baseIdx + i] === 0) {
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
            const rested: boolean = c.rested(
              a,
              k,
              link.probes[0]!,
              shape.bone,
            );

            // The link pair's certificate: every allowance is no more than
            // zero, so a bound past the cut leaves every probe beyond it.
            if (certifies && !rested) {
              const gap: number = humanArmTrajectoryBoxGap(
                (probeBox ??= humanArmTrajectoryProbeBox(own, link.probes)),
                (bounds[i] ??= humanArmTrajectoryShapeBox(shape)),
              );
              const least: number =
                gap > Math.max(0, floor)
                  ? gap
                  : certifyLink === undefined
                    ? -Infinity
                    : certifyLink(link.solids, other.solid(i), floor);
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
                Math.hypot(p.x - scx, p.y - scy, p.z - scz) - sRad - r;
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
