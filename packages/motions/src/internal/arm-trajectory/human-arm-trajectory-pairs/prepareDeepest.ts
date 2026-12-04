import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry, IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import { type IPlacedHumanArmColliders, prepareFixedArmCollisionSolid, prepareHumanArmShapeGap } from "../../arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import type { IHumanArmTrajectoryLinksLink } from "../kinematics/IHumanArmTrajectoryLinksLink";
import { humanArmTrajectoryBoxGap } from "../clearance/humanArmTrajectoryBoxGap";
import { humanArmTrajectoryProbeBox } from "../clearance/humanArmTrajectoryProbeBox";
import { humanArmTrajectoryShapeBox } from "../clearance/humanArmTrajectoryShapeBox";
import { prepareHumanArmShapeBoxDistance } from "../../arm-shape/prepareHumanArmShapeBoxDistance";
import { prepareHumanArmTrajectoryLinks } from "../kinematics/prepareHumanArmTrajectoryLinks";
import { prepareHumanLinkCertificateCertify } from "../../limb-chain-placement/prepareHumanLinkCertificateCertify";
import { readHumanArmExcessBucket } from "../solver/readHumanArmExcessBucket";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IPair as IHumanArmTrajectoryPairsPair } from "./IPair";
import { prepareExact as humanArmTrajectoryOverlapPrepareExact } from "../human-arm-trajectory-overlap/prepareExact";
import type { INear } from "./INear";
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
 * Each segment's deepest collider probe against each shape near it at a
 * waypoint, the tangle audit's pairs: by the audit part the probe belongs to
 * and the shape, a pair the audit does not read (one part, or two that share
 * a joint) left out.
 *
 * Each part is read against a shape first as one link pair
 * (`HumanArmTrajectoryLinks`, `HumanAuditModel.certify`). Separated boxes
 * certify clearance before GJK reads the part's solids. A pair clear by more than the cut is
 * left unread with that bound, its probes never read. The pairs left are read
 * probe by probe, each probe's distance bounded first by the shape's bounding
 * sphere and the hull's box, and read exactly only where those bounds could
 * not settle it (branch and bound). This is the discrete reading at the
 * waypoint, trajopt's per-timestep contact; the trajectory between waypoints is
 * read by the sweeps (`HumanArmTrajectorySweep.links`), each frame step its
 * own reading, so every reading has its own row.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter cut: How far short of its bound a pair may be left unread,
 * millimetres (`CUT` where the reading's users need no more; negative, how
 * little past it, for a reader that refuses only past a slack); every pair
 * in reach is read when absent.
 * Returns: The preparation by the waypoint, whose reader gives the pairs by
 * part and shape at the arm placed there. Its `stop` is a predicate on an
 * established depth that can only stay true as the pair grows deeper, for a
 * reader that needs one rejecting witness, and the pairs run through the
 * first such witness if any; its `excess` receives every bound the reading
 * settles a probe by (`IHumanArmExcess`), complete where `stop` never fires.
 * ://doi.org/10.1177/0278364914528132
 * @see https://doi.org/10.1177/0278364914528132
 */
export function prepareDeepest(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  cut: number = Infinity,
): (
  k: number,
) => (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  stop?: (short: number) => boolean,
  excess?: IHumanArmExcess,
  colliders?: IPlacedHumanArmColliders,
) => IHumanArmTrajectoryPairsPair[] {
  const floor: number = cut / 1000;
  const certifies: boolean = floor < Infinity;
  const upper: number = readHumanArmExcessBucket(a, "upper");
  const lower: number = readHumanArmExcessBucket(a, "lower");
  const hand: number = readHumanArmExcessBucket(a, "hand");
  const exactAt: (k: number) => (index: number) => boolean =
    humanArmTrajectoryOverlapPrepareExact(c, a);
  return (
    k: number,
  ): ((
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    stop?: (short: number) => boolean,
    excess?: IHumanArmExcess,
    colliders?: IPlacedHumanArmColliders,
  ) => IHumanArmTrajectoryPairsPair[]) => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
    const links: (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      colliders?: IPlacedHumanArmColliders,
    ) => IHumanArmTrajectoryLinksLink[] = prepareHumanArmTrajectoryLinks(
      c,
      a,
      k,
    );
    const exact: (index: number) => boolean = exactAt(k);
    // A segment no human body carries is read exactly as a solid
    // (`HumanArmTrajectoryOverlap.prepareEmbedded`), unless the hand rests on
    // it, whose contact its probes read.
    const near: readonly INear[] = c.reachable[a]![k]!.flatMap(
      (shape: number): INear[] => {
        if (exact(shape)) return [];
        const s: IAutoMovieMotionHumanArmGeometry.IShape =
          frame.shapes[shape]!;
        return [
          {
            index: shape,
            shape: s,
            box: prepareHumanArmShapeBoxDistance(s),
            bounds: certifies ? humanArmTrajectoryShapeBox(s) : undefined,
            solid: certifies ? prepareFixedArmCollisionSolid(frame, shape) : undefined,
            query: prepareHumanArmShapeGap(frame, shape),
          },
        ];
      },
    );
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      stop?: (short: number) => boolean,
      excess?: IHumanArmExcess,
      colliders?: IPlacedHumanArmColliders,
    ): IHumanArmTrajectoryPairsPair[] => {
      const out: IHumanArmTrajectoryPairsPair[] = [];
      for (const link of links(placed, colliders)) {
        const bucket: number =
      link.owner === "upper" ? upper : link.owner === "lower" ? lower : hand;
        let probeBox: HumanArmTrajectoryBox | undefined;
        for (const { index: shape, shape: s, box, bounds, solid, query } of near) {
          if (frame.related[link.part]?.[s.part] === true) continue;

      // The part's screen: its probes' sphere against the shape's.
          const apart: number =
        AutoMovieEngineVector3.distance(link.centre, s.centre) -
        link.radius -
        s.radius;
          if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
            note(excess, bucket, -1000 * apart);
            continue;
          }

          const rested: boolean = c.rested(a, k, link.probes[0]!, s.bone);

      // The link pair's certificate: every allowance is no more than zero,
      // so a bound past the cut leaves every probe of the pair beyond it.
          if (bounds !== undefined && !rested) {
            const gap: number = humanArmTrajectoryBoxGap(
              (probeBox ??= humanArmTrajectoryProbeBox(placed, link.probes)),
              bounds,
            );
            const least: number =
          gap > Math.max(0, floor)
            ? gap
            : solid === undefined || link.solids.length === 0
              ? -Infinity
              : prepareHumanLinkCertificateCertify(link.offset)(
                  link.solids,
                  solid(),
                  floor,
                );
            if (least > floor) {
              const short: number = -1000 * least;
              out.push({
                probe: link.probes[0]!,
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
          let known: IHumanArmTrajectoryPairsPair | undefined;
          for (const probe of link.probes) {
            const [p, r]: readonly [IAutoMovieVector3, number] =
          placed.probes[probe]!;
            const allowance: number = c.allowed(a, k, probe, shape);

        // Two closed-form lower bounds on the probe's distance to the
        // shape, the tighter kept: the shape's bounding sphere and the
        // hull's box. A probe they show no deeper than the pair's deepest
        // so far is not read exactly: it could not replace it (branch and
        // bound).
            const bound: number =
          1000 *
          (allowance -
            (Math.max(
              AutoMovieEngineVector3.distance(p, s.centre) - s.radius,
              box(p),
            ) -
              r));
            if (known !== undefined && bound <= known.short) continue;
            if (bound < -cut && !rested) {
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
