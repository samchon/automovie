import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPartContacts } from "../../arm-trajectory/clearance/prepareHumanPartContacts";
import { prepareCentre as autoMovieMotionHumanAuditTangleModelPrepareCentre } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareCentre";
import type { IAutoMovieMotionHumanAuditExemption } from "../../human-motion-verdict/IAutoMovieMotionHumanAuditExemption";
import type { Pair as IAutoMovieMotionHumanAuditExemptionPair } from "../../human-motion-verdict/i-auto-movie-motion-human-audit-exemption/Pair";
import { prepareHumanLinkCertificatePair } from "../../limb-chain-placement/prepareHumanLinkCertificatePair";
import { prepareHumanLinkCertificateSegment } from "../../limb-chain-placement/prepareHumanLinkCertificateSegment";
import { prepareMotionHumanAuditDepths } from "../prepareMotionHumanAuditDepths";
import type { Centre } from "./Centre";
import type { Depths } from "./Depths";
import type { Due as AutoMovieMotionHumanAuditTangleMarginDue } from "./Due";
import type { IOwnResult } from "./IOwnResult";
import type { IReading as IAutoMovieMotionHumanAuditTangleMarginReading } from "./IReading";
import type { IWithinContact } from "./IWithinContact";
import type { IWithinPair } from "./IWithinPair";
import { NANOMETRE as AUTO_MOVIE_MOTION_HUMAN_AUDIT_TANGLE_MARGIN_NANOMETRE } from "./NANOMETRE";
import { prepareExact as autoMovieMotionHumanAuditTangleMarginPrepareExact } from "./prepareExact";
import { prepareOwn as autoMovieMotionHumanAuditTangleMarginPrepareOwn } from "./prepareOwn";

/*
 * What lets the penetration audits (`AutoMovieMotionHumanAuditTangle` of one
 * body, `AutoMovieMotionHumanAuditPartner` of two) leave a pair of segments
 * unread at the grid instants a reading certifies, by conservative advancement
 * (`advanceGrid`): a pair's margin, how far its depth can still grow
 * before a reading of it could change the audit's record, and each segment's
 * travel, how far any point of it can move between two grid instants.
 *
 * A probe's depth in a segment, zero outside, is the distance to the segment's
 * surface from inside, so it grows no faster than the probe and the segment's
 * surface move toward each other. Its room
 * (`prepareMotionHumanAuditDepths`), the most over the segment's
 * shapes of a bounding sphere's radius less the probe's distance from its
 * centre, bounds the depth from above and moves no faster either. So a probe
 * read at depth `d` with room `r` lies, an instant later, no deeper than the
 * lesser of `d` and `r` plus the two segments' travel between the instants; a
 * pair whose every probe stays at or below the depth the audit has already
 * recorded for it adds nothing there, which is the margin. A pair whose
 * bounding spheres do not meet is not read at all, and its spheres stay apart
 * while the two segments travel less than the gap between them (each sphere's
 * centre lies within its segment's extent), so that gap is its margin. The
 * travel of a segment between two neighbouring grid instants is the distance
 * its origin moved plus its extent (`IPart.extent`) times the chord of the
 * angle it turned (a rigid motion moves a point `x` from the origin by the
 * origin's move plus `(R2 - R1) x`, whose length is at most `2 sin(angle / 2)
 *
 * |x|`); summed over the steps between two instants it bounds how far any of
 *
 * Its points moved between them, by the triangle inequality. The poses are the
 * motion's own on its grid, read anyway by the audit, so the bound is measured,
 * never estimated.
 */

/**
 * Prepare every pair of a placed pose's segments passing into each other.
 *
 * It reads pairs beyond their reference depths, each once with the deeper
 * direction: the reading of `AutoMovieMotionHumanAuditTangle.pose`. A caller
 * certifying pairs across a motion's instants passes `due`, and a pair whose
 * index (`i * parts + j`, `i < j`) is not due is not read. Every pair read
 * gives a reading. With `apart` it is the gap between the bounding spheres
 * when they do not meet. Otherwise it is its base (the least of both
 * directions' `own` bases and its `exact` base) and its depth: the greatest
 * probe excess both ways and the exact excess, less any allowance. The pair's
 * record is the greatest such depth above a nanometre.
 *
 * @param m The body's model.
 * @param exempt The declared contacts not to read, or to read only beyond a
 *   depth.
 * @param include Select fixed pair indices once before preparing their
 *   geometry. The per-pose gate can further restrict this set.
 * @returns The reader on the body's placed segments, with whether each of
 *   the exempt contacts holds there, and the certifying caller's gate, every
 *   pair within reach read when absent: the readings, each with its pair
 *   where it passes, `a` the segment whose probe lies deeper, with `seconds`
 *   zero.
 */
export function prepareWithin(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  exempt: readonly IAutoMovieMotionHumanAuditExemption[],
  include?: AutoMovieMotionHumanAuditTangleMarginDue,
): (
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  holds: readonly boolean[],
  due?: AutoMovieMotionHumanAuditTangleMarginDue,
) => IAutoMovieMotionHumanAuditTangleMarginReading[] {
  const count: number = m.parts.length;
  const centred: readonly Centre[] = m.parts.map(
    autoMovieMotionHumanAuditTangleModelPrepareCentre,
  );
  const targeted: readonly Depths[] = m.parts.map(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart): Depths =>
      prepareMotionHumanAuditDepths(part.shapes),
  );
  let solids: ReturnType<typeof prepareHumanPartContacts> | undefined;
  const links: (
    | ReturnType<typeof prepareHumanLinkCertificateSegment>
    | undefined
  )[] = [];
  const pairs: IWithinPair[] = [];
  for (let i: number = 0; i < count; i++)
    for (let j: number = i + 1; j < count; j++) {
      if (m.related[i]![j]!) continue;
      const index: number = i * count + j;
      if (include !== undefined && !include(index)) continue;
      const a: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[i]!;
      const b: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[j]!;
      pairs.push({
        i,
        j,
        index,
        reach: a.radius + b.radius,
        contacts: exempt.flatMap(
          (
            e: IAutoMovieMotionHumanAuditExemption,
            place: number,
          ): IWithinContact[] =>
            e.pairs.some(
              (
                [one, other]: IAutoMovieMotionHumanAuditExemptionPair,
              ): boolean =>
                (one === a.bone && other === b.bone) ||
                (one === b.bone && other === a.bone),
            )
              ? [{ place, depth: e.depth }]
              : [],
        ),
      });
    }
  return (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    holds: readonly boolean[],
    due?: AutoMovieMotionHumanAuditTangleMarginDue,
  ): IAutoMovieMotionHumanAuditTangleMarginReading[] => {
    const out: IAutoMovieMotionHumanAuditTangleMarginReading[] = [];
    const centres: IAutoMovieVector3[] = placed.map(
      (
        p: IAutoMovieMotionHumanColliders.IPlaced,
        i: number,
      ): IAutoMovieVector3 => centred[i]!(p),
    );
    for (const pair of pairs) {
      const { i, j, index, reach }: IWithinPair = pair;
      if (due !== undefined && !due(index)) continue;

      // Two segments whose bounding spheres are apart are not read, and
      // their spheres stay apart while the two travel less than the gap
      // (each centre lies within the segment's extent), so the gap itself
      // is the margin.
      const apart: number = AutoMovieCoreVector3.distance(
        centres[i]!,
        centres[j]!,
      );
      if (apart >= reach) {
        out.push({ index, base: apart - reach, apart: true, depth: 0 });
        continue;
      }
      const contacts: readonly IWithinContact[] = pair.contacts.filter(
        (contact: IWithinContact): boolean => holds[contact.place]!,
      );
      if (
        contacts.some(
          (contact: IWithinContact): boolean => contact.depth === undefined,
        )
      )
        continue;

      // Two segments their link pair's certificate shows apart hold no
      // probe of either inside the other, and none enters while the two
      // travel less than that clearance (`prepareHumanLinkCertificateClearance`),
      // so it is the pair's margin as the spheres' gap is.
      if (pair.clearance === undefined) {
        links[i] ??= prepareHumanLinkCertificateSegment(m.parts[i]!);
        links[j] ??= prepareHumanLinkCertificateSegment(m.parts[j]!);
        pair.clearance = prepareHumanLinkCertificatePair(links[i]!, links[j]!);
      }
      const clear: number = pair.clearance(placed[i]!, placed[j]!);
      if (clear > 0) {
        out.push({ index, base: clear, apart: true, depth: 0 });
        continue;
      }
      // Only a pair that survives both screens needs the neutral
      // contact depths and probe references. Bind each once.
      pair.forward ??= autoMovieMotionHumanAuditTangleMarginPrepareOwn(m, i, j);
      pair.backward ??=
        autoMovieMotionHumanAuditTangleMarginPrepareOwn(m, j, i);
      solids ??= prepareHumanPartContacts(m);
      pair.exact ??=
        autoMovieMotionHumanAuditTangleMarginPrepareExact(m, i, j, solids);
      const forward: IOwnResult = pair.forward(
        placed[i]!,
        targeted[j]!(placed[j]!),
      );
      const backward: IOwnResult = pair.backward(
        placed[j]!,
        targeted[i]!(placed[i]!),
      );
      // The probes screen the pair; its two segments' exact convex depth is
      // read wherever they do, so a face passing between corners is not
      // undercounted (`prepareExact`).
      const whole: IOwnResult = pair.exact(placed[i]!, placed[j]!);
      const depth: number =
        Math.max(forward.excess, backward.excess, whole.excess) -
        Math.max(
          0,
          ...contacts.map(
            (contact: IWithinContact): number => contact.depth ?? 0,
          ),
        );
      out.push({
        index,
        base: Math.min(forward.base, backward.base, whole.base),
        apart: false,
        depth,
        ...(depth > AUTO_MOVIE_MOTION_HUMAN_AUDIT_TANGLE_MARGIN_NANOMETRE
          ? {
              pair: {
                a: placed[forward.excess >= backward.excess ? i : j]!.bone,
                b: placed[forward.excess >= backward.excess ? j : i]!.bone,
                depth,
                time: 0,
              },
            }
          : {}),
      });
    }
    return out;
  };
}
