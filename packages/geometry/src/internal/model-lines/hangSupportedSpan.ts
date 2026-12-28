import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundingBound } from "../scalar-arithmetic/roundingBound";
import { addScaled, distance, scale } from "../vectors/vector3";
import type { IHangingContact } from "./IHangingContact";
import type { IHangingSpan } from "./IHangingSpan";
import type { ILineContact } from "./ILineContact";
import type { ILineSpan } from "./ILineSpan";
import type { ILineStop } from "./ILineStop";
import type { IPreparedHangingContact } from "./IPreparedHangingContact";
import { contactTangent } from "./contactTangent";
import { extendContact } from "./extendContact";
import { hangSpan } from "./hangSpan";
import { prepareHangingContact } from "./prepareHangingContact";
import { roundDistance } from "./roundDistance";

/**
 * Spend one original free stretch's length on all the arcs and catenaries
 * it needs. A guide missed when taut can meet the hanging curve. Start on
 * its side facing the taut chord and share the budget in proportion to the
 * resulting chords. Neither that split nor the arc extensions renumber the
 * free stretches selected by the author.
 */
export function hangSupportedSpan(
  span: ILineSpan, length: number, within: number,
  before?: ILineStop.IRound, after?: ILineStop.IRound,
): readonly (ILineContact | IHangingSpan)[] {
  const first: IHangingContact = { point: span.from, body: before };
  const last: IHangingContact = { point: span.to, body: after };
  const held: IHangingContact[] = [first];
  let free: IHangingSpan | undefined;
  if (span.clear) {
    const chord: IAutoMovieVector3[] = [span.from, span.to];
    for (const body of span.clear) {
      const near = roundDistance(body, chord);
      // A neighbour inside the support has no tangent. The declaration
      // explicitly ignores this body for routing, even when hanging.
      if (near.distance < body.radius) continue;
      free ??= hangSpan(span.from, span.to, length, within);
      if (roundDistance(body, free.points).distance >= body.radius) continue;
      const point: IAutoMovieVector3 = addScaled(
        near.point,
        near.radial,
        body.radius / near.distance - 1,
      );
      if (distance(point, held.at(-1)!.point) && distance(point, last.point))
        held.push({ point, body });
    }
  }
  if (held.length === 1 && !before && !after)
    return [free ?? hangSpan(span.from, span.to, length, within)];
  held.push(last);
  const result: (ILineContact | IHangingSpan)[] = [];
  const lengths: number[] = [];
  let total: number = 0;
  for (let i: number = 1; i < held.length; ++i) {
    const metres: number = distance(held[i - 1]!.point, held[i]!.point);
    lengths.push(metres);
    total += metres;
  }
  // A prescribed order can require more than the available slack.
  // Keep the original line so the clearance check can report its witness.
  if (total >= length)
    return [free ?? hangSpan(span.from, span.to, length, within)];
  for (let i: number = 0; i < lengths.length; ++i) {
    const start: IHangingContact = held[i]!;
    const end: IHangingContact = held[i + 1]!;
    const budget: number = length * (lengths[i]! / total);
    const startPrep: IPreparedHangingContact | null = prepareHangingContact(start);
    const endPrep: IPreparedHangingContact | null = prepareHangingContact(end);
    const arcTol: number = Math.max(within / 32, roundingBound(16, budget));
    const outerTol: number = Math.max(within / 16, roundingBound(16, budget));
    let left: ILineContact | undefined;
    let right: ILineContact | undefined;
    let prevLeftTurn: number | undefined;
    let prevRightTurn: number | undefined;
    let prevChange: number = Infinity;
    // Each end consumes part of this budget. Update the other end against
    // that boundary, stopping once both departure points move within the share
    // of `within` allocated to contact placement.
    if (startPrep || endPrep) {
      for (let step: number = 0; step < MAX_OUTER_STEPS; ++step) {
        const a: IAutoMovieVector3 = left?.to ?? start.point;
        const b: IAutoMovieVector3 = right?.to ?? end.point;
        const leftMargin: number | undefined =
          prevLeftTurn !== undefined && startPrep && prevChange < Infinity
            ? Math.max((4 * prevChange) / startPrep.body.radius, (4 * arcTol) / startPrep.body.radius)
            : undefined;
        left = extendContact(
          startPrep,
          b,
          budget - (right?.length ?? 0),
          arcTol,
          prevLeftTurn,
          leftMargin,
        );
        const rightMargin: number | undefined =
          prevRightTurn !== undefined && endPrep && prevChange < Infinity
            ? Math.max((4 * prevChange) / endPrep.body.radius, (4 * arcTol) / endPrep.body.radius)
            : undefined;
        right = extendContact(
          endPrep,
          left?.to ?? start.point,
          budget - (left?.length ?? 0),
          arcTol,
          prevRightTurn,
          rightMargin,
        );
        if (!startPrep || !endPrep || (!left && !right)) break;
        const change: number =
          distance(a, left?.to ?? start.point) +
          distance(b, right?.to ?? end.point);
        if (change <= outerTol) break;
        prevLeftTurn = left?.turn;
        prevRightTurn = right?.turn;
        prevChange = change;
      }
    }
    const from: IHangingContact = { ...start, point: left?.to ?? start.point };
    const to: IHangingContact = { ...end, point: right?.to ?? end.point };
    const remaining: number = budget -
      (left?.length ??
      0) -
      (right?.length ??
      0);
    if (left) result.push(left);
    result.push(
      contactTangent(
        from,
        to,
        hangSpan(from.point, to.point, remaining, within),
      ),
    );
    if (right) {
      const arc: ILineContact = right;
      result.push({
        ...arc,
        from: arc.to,
        to: arc.from,
        at: (share, radius) => arc.at(1 - share, radius),
        tangent: (share) => scale(arc.tangent(1 - share), -1),
      });
    }
  }
  return result;
}

/** Deterministic iteration cap on coupled two-support departure updates. */
const MAX_OUTER_STEPS: number = 24;
