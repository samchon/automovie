import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundingBound } from "../scalar-arithmetic/roundingBound";
import { distance, scale } from "../vectors/vector3";
import type { IHangingContact } from "./IHangingContact";
import type { IHangingSpan } from "./IHangingSpan";
import type { ILineContact } from "./ILineContact";
import type { IPreparedHangingContact } from "./IPreparedHangingContact";
import { contactTangent } from "./contactTangent";
import { departuresWithin } from "./departuresWithin";
import { extendContact } from "./extendContact";
import { hangSpan } from "./hangSpan";
import { prepareHangingContact } from "./prepareHangingContact";

/**
 * Hang a length of line between places that follow each other, with the arcs it lays on the
 * supports there.
 *
 * The length is shared in proportion to the chords. `null` where it does not reach over all places.
 *
 * @param within Greatest distance of a point drawn on a free stretch from its curve, metres.
 * @returns `settled` is `true` where every place at which the line leaves a support lies within a
 *   sixteenth of `within` of the exact one, measured along the arc.
 */
export function hangBetween(
  held: readonly IHangingContact[], length: number, within: number,
): { readonly pieces: readonly (ILineContact | IHangingSpan)[]; readonly settled: boolean } | null {
  const lengths: number[] = [];
  let total: number = 0;
  for (let i: number = 1; i < held.length; ++i) {
    const metres: number = distance(held[i - 1]!.point, held[i]!.point);
    lengths.push(metres);
    total += metres;
  }
  if (total >= length) return null;
  const pieces: (ILineContact | IHangingSpan)[] = [];
  let settled: boolean = true;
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
    let hung: IHangingSpan | undefined;
    let prevLeftTurn: number | undefined;
    let prevRightTurn: number | undefined;
    let prevChange: number = Infinity;
    // Each end consumes part of this budget. Update the other end against that boundary. One
    // support alone is settled by the bracket of its search, two by the bound on both places.
    if (startPrep || endPrep) {
      for (let step: number = 0; ; ++step) {
        if (step === MAX_OUTER_STEPS) {
          settled = false;
          break;
        }
        hung = undefined;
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
        if (!startPrep || !endPrep) break;
        const change: number =
          distance(a, left?.to ?? start.point) +
          distance(b, right?.to ?? end.point);
        // A small move alone says nothing about the way that is left.
        if (change <= outerTol) {
          hung = hang(Number.EPSILON);
          if (departuresWithin(
            hung, { prepared: startPrep, arc: left }, { prepared: endPrep, arc: right }, outerTol,
          )) break;
          if (change >= prevChange) {
            settled = false;
            break;
          }
        }
        prevLeftTurn = left?.turn;
        prevRightTurn = right?.turn;
        prevChange = change;
      }
    }
    if (left) pieces.push(left);
    pieces.push(
      contactTangent(
        { ...start, point: left?.to ?? start.point },
        { ...end, point: right?.to ?? end.point },
        hung ?? hang(),
      ),
    );
    if (right) {
      const arc: ILineContact = right;
      pieces.push({
        ...arc,
        from: arc.to,
        to: arc.from,
        at: (share, radius) => arc.at(1 - share, radius),
        tangent: (share) => scale(arc.tangent(1 - share), -1),
      });
    }

    /** Hang what both arcs leave of the budget. */
    function hang(share?: number): IHangingSpan {
      return hangSpan(
        left?.to ?? start.point,
        right?.to ?? end.point,
        budget - (left?.length ?? 0) - (right?.length ?? 0),
        within * CHORD_SHARE,
        share,
      );
    }
  }
  return { pieces, settled };
}

/** Deterministic iteration cap on coupled two-support departure updates. */
const MAX_OUTER_STEPS: number = 24;

/** What the chords of a free stretch take of the tolerance. Its two ends on the supports take a sixteenth each. */
const CHORD_SHARE: number = 7 / 8;
