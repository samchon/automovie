import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundingBound } from "../scalar-arithmetic/roundingBound";
import { addScaled, distance, scale } from "../vectors/vector3";
import type { IHangingContact } from "./IHangingContact";
import type { IHangingSpan } from "./IHangingSpan";
import type { IHangingStretch } from "./IHangingStretch";
import type { ILineContact } from "./ILineContact";
import type { ILineSpan } from "./ILineSpan";
import type { ILineStop } from "./ILineStop";
import { cornerMiss } from "./cornerMiss";
import { hangBetween } from "./hangBetween";
import { hangSpan } from "./hangSpan";
import { roundDistance } from "./roundDistance";
import { slideContact } from "./slideContact";

/**
 * Spend one original free stretch's length on all the arcs and catenaries
 * it needs. A guide missed when taut can meet the hanging curve. Start on
 * its side facing the taut chord and share the budget in proportion to the
 * resulting chords. Neither that split nor the arc extensions renumber the
 * free stretches selected by the author.
 *
 * Where the arcs on both sides of such a guide meet at an angle, its place slides until the line
 * lies within a sixteenth of the tolerance of the shortest way over it.
 *
 * @param within Greatest distance of a point drawn on a free stretch from its curve, metres.
 *   Each place where the line leaves a support takes a sixteenth of it.
 * @param tell Hears what the answer does not meet.
 */
export function hangSupportedSpan(
  span: ILineSpan, length: number, within: number,
  before?: ILineStop.IRound | ILineContact, after?: ILineStop.IRound | ILineContact,
  tell?: (unmet: IHangingStretch.Unmet) => void,
): readonly (ILineContact | IHangingSpan)[] {
  const first: IHangingContact = before?.type === "contact"
    ? { point: span.from, body: before.body, tangent: before.tangent(1) }
    : { point: span.from, body: before };
  const last: IHangingContact = after?.type === "contact"
    ? { point: span.to, body: after.body, tangent: scale(after.tangent(0), -1) }
    : { point: span.to, body: after };
  let held: IHangingContact[] = [first];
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
  let laid = hangBetween(held, length, within);
  // A prescribed order can require more than the available slack.
  // Keep the original line so the clearance check can report its witness.
  if (!laid) {
    tell?.("order");
    return [free ?? hangSpan(span.from, span.to, length, within)];
  }
  const tolerance: number = Math.max(within / 16, roundingBound(16, length));
  let miss: number = greatestMiss(laid.pieces);
  // Each round that is kept halves the miss at least, so the rounds end.
  while (miss > tolerance) {
    const moved: IHangingContact[] = slideHeld(held, laid.pieces);
    const next = hangBetween(moved, length, within);
    const left: number = next ? greatestMiss(next.pieces) : Infinity;
    if (!next || left > miss / 2) {
      tell?.("contact");
      return laid.pieces;
    }
    held = moved;
    laid = next;
    miss = left;
  }
  if (!laid.settled) tell?.("contact");
  return laid.pieces;
}

/** The greatest bend of the line on a guide between both ends, metres. */
function greatestMiss(pieces: readonly (ILineContact | IHangingSpan)[]): number {
  let most: number = 0;
  for (let i: number = 1; i < pieces.length; ++i) {
    const [before, after] = [pieces[i - 1]!, pieces[i]!];
    // Only the two arcs of a guide follow each other. The arcs at both ends of the stretch have
    // the tight arc of their body beside them, which `layCourse` reads with them.
    if ("type" in before && "type" in after) most = Math.max(most, cornerMiss([before, after]));
  }
  return most;
}

/** Slide each guide between both ends towards the places where its two neighbours are left. */
function slideHeld(
  held: readonly IHangingContact[], pieces: readonly (ILineContact | IHangingSpan)[],
): IHangingContact[] {
  const hung: readonly IHangingSpan[] = pieces.filter(
    (piece): piece is IHangingSpan => !("type" in piece),
  );
  return held.map((contact, i) =>
    contact.body && i > 0 && i < held.length - 1
      ? {
          ...contact,
          point: slideContact(contact.body, contact.point, hung[i - 1]!.start, hung[i]!.end),
        }
      : contact,
  );
}
