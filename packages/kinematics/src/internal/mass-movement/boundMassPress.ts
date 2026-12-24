import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelContact } from "./ILevelContact";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILoadRegion } from "./ILoadRegion";
import type { IMassPiece } from "./IMassPiece";
import type { IMassPress } from "./IMassPress";
import type { IMassRepeat } from "./IMassRepeat";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { outlineSharedLoad } from "./outlineSharedLoad";
import { placeMassContacts } from "./placeMassContacts";
import { readContactShare } from "./readContactShare";
import { readPolynomial } from "./readPolynomial";
import { refuseMass } from "./refuseMass";
import { repeatMassPlace } from "./repeatMassPlace";

/** Rounding of a place that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/** Precision of a load that comes from a solved height, as a part of the weight. */
const PRECISION: number = 1e-7;

/**
 * Bound where the whole load presses at both ends of each piece.
 *
 * Where contacts change, only those of both sides bear, so that a contact begins and ends
 * without a load. That does not hold where nothing stays, at a flight, where the plane
 * changes and where a mass joins with a support of its own. There both sides stand for
 * themselves and the load jumps. A statement about a share or a force of a contact speaks
 * of the time between its changes.
 *
 * @param habit Whether contacts are only the parts that are pressed by habit.
 * @returns For each piece its begin and its end, or `null` in a flight.
 */
export function boundMassPress(
  group: ILevelGroup,
  pieces: readonly IMassPiece[],
  habit: boolean,
  tolerance: number,
): IAutoMovieStagingResult<readonly (readonly [IMassPress, IMassPress] | null)[]> {
  const { phases, repeats, gravity } = group;
  const { turn: [[xx, xz], [zx, zz]], shift }: IMassRepeat = repeatMassPlace(group);
  // Contacts of the first phase, where they are at the end of the last one.
  const next = (contacts: readonly ILevelContact[]): readonly ILevelContact[] => contacts.map((contact) => ({
    ...contact,
    corners: contact.corners.map(({ x, y, z }): Vector => ({ x: xx * x + xz * z + shift[0], y, z: zx * x + zz * z + shift[1] })),
  }));

  // What bears on over a change of phases, or nothing where nothing does.
  function keep(own: readonly ILevelContact[], side: 0 | 1, index: number): readonly ILevelContact[] {
    const piece: IMassPiece = pieces[index]!;
    const wraps: boolean = index + (side ? 1 : -1) === (side ? pieces.length : -1);
    if (wraps && !repeats) return [];
    const other: IMassPiece = pieces[wraps ? (side ? 0 : pieces.length - 1) : index + (side ? 1 : -1)]!;
    const [before, after]: readonly [IMassPiece, IMassPiece] = side ? [piece, other] : [other, piece];
    const { joins, contacts, source } = phases[after.phase]!;
    const jump: number = readPolynomial(after.plane, 0) - readPolynomial(before.plane, before.length) + (wraps ? group.turn.enter(repeats!.shift).y : 0);
    if (!other.bears || Math.abs(jump) > tolerance || (joins.length > 0 && contacts.length === source.contacts.length)) return [];
    if (!wraps) return own.filter(({ relation }) => phases[other.phase]!.contacts.some((one) => one.relation === relation));
    // A repeated movement meets the same places again, though not under the same number.
    const met: readonly ILevelContact[] = placeMassContacts(group, other, side ? 0 : other.length, habit);
    const [here, there]: readonly (readonly ILevelContact[])[] = side ? [own, next(met)] : [next(own), met];
    return own.filter((_, one) => there!.some(({ corners }) => {
      const way: Vector = V.subtract(V.mean(corners), V.mean(here![one]!.corners));
      return Math.hypot(way.x, way.z) <= tolerance;
    }));
  }

  const presses: (readonly [IMassPress, IMassPress] | null)[] = [];
  for (const [index, piece] of pieces.entries()) {
    if (!piece.bears) {
      presses.push(null);
      continue;
    }
    const sides: IMassPress[] = [];
    for (const side of [0, 1] as const) {
      const own: readonly ILevelContact[] = placeMassContacts(group, piece, side * piece.length, habit);
      const inside: boolean = pieces[index + (side ? 1 : -1)]?.phase === piece.phase;
      const kept: readonly ILevelContact[] = inside ? own : keep(own, side, index);
      const joined: boolean = kept.length > 0;
      const contacts: readonly ILevelContact[] = joined ? kept : own;
      const heights: readonly number[] = own.flatMap(({ corners }) => corners.map(({ y }) => y));
      const { source: { phase } } = phases[piece.phase]!;
      if (Math.max(...heights) - Math.min(...heights) > 2 * tolerance)
        return refuseMass(MASS_MOVEMENT, "unsupported", Math.max(...heights) - Math.min(...heights), "Contacts of a phase that stay on one level plane", `The contacts of phase ${phase} move to different levels. Contacts on several levels are not implemented yet.`, "Let them move together, or wait for a version that has it.");
      const force: Vector = { x: 0, y: readPolynomial(piece.press, side * piece.length), z: 0 };
      const loaded: boolean = force.y > PRECISION * piece.mass * gravity;
      const region: ILoadRegion = outlineSharedLoad(contacts.map((contact) => {
        const states: boolean = contact.share !== null || contact.force !== null;
        if (states && !inside && joined) return { corners: contact.corners, least: 0, most: 1 };
        if (!loaded) return { corners: contact.corners, least: contact.share ?? 0, most: contact.share ?? 1 };
        return { corners: contact.corners, ...readContactShare(contact, force) };
      }), ROUNDING * Math.max(tolerance, ...own.flatMap(({ corners }) => corners.map(({ x, z }) => Math.hypot(x, z)))));
      if (!region.bears)
        return refuseMass(MASS_MOVEMENT, "missed", force.y, "Shares, forces and limits that add up to the load", `At ${piece.begin + side * piece.length} s the contacts of phase ${phase}, on relation ${contacts.map(({ relation }) => relation).join(", ")}, have to bear ${force.y} N together, and what is stated of them adds up to more or to less.`, "Leave one share open, or state limits that can bear the load.");
      sides.push({ contacts, region, joined });
    }
    presses.push([sides[0]!, sides[1]!]);
  }
  return { success: true, value: presses };
}
