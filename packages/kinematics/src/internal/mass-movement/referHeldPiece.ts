import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelHold } from "./ILevelHold";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassSpan } from "./IMassSpan";
import { addPolynomials as add } from "./addPolynomials";
import { cutLevelCurve } from "./cutLevelCurve";
import { placeMassContacts } from "./placeMassContacts";
import { readPolynomial } from "./readPolynomial";

/** Distance by which a bearer may move against the reference and count as fixed, in lengths. */
const FIXED: number = 1e-9;

/** Parts of a piece at which it is read. Two cubics that are equal at four seconds are equal. */
const READ: readonly number[] = [0, 1 / 3, 2 / 3, 1];

/**
 * Choose the point about which the moments of a piece are told.
 *
 * It is the mean of the corners that bear, and goes with them, or that of the holds where no
 * contact bears. So contacts that move together stay as they are against it, and what they
 * can give does not change. Friction in motion turns with the slip, so a contact that slides counts
 * as moving.
 *
 * @param length Size of the movement, metres.
 */
export function referHeldPiece(
  group: ILevelGroup,
  span: IMassSpan,
  holds: readonly ILevelHold[],
  length: number,
): { readonly about: ILevelPolynomials; readonly moving: boolean } {
  const { phases, turn, set } = group;
  const { contacts } = phases[span.phase]!;
  const time: number = span.end - span.begin;
  const piece = { phase: span.phase, begin: span.begin, length: time };
  const ways: readonly ILevelPolynomials[] = holds.map(({ at }) =>
    cutLevelCurve(at, span, turn, set),
  );
  const corners = (at: number): readonly Vector[] => placeMassContacts(group, piece, at, false).flatMap(
    (contact) => contact.corners,
  );

  let about: ILevelPolynomials = { x: [0], y: [0], z: [0] };
  const gather = ({ x, y, z }: ILevelPolynomials, part: number): void => {
    about =
      { x: add(about.x, x, part), y: add(about.y, y, part), z: add(about.z, z, part) };
  };
  const turns: boolean = contacts.some((contact) => contact.turns);
  if (turns) {
    const [from, to]: readonly [Vector, Vector] = [
      V.mean(corners(0)),
      V.mean(corners(time)),
    ];
    const line = (axis: "x" | "y" | "z"): number[] => [
      from[axis],
      (to[axis] - from[axis]) / time,
    ];
    about = { x: line("x"), y: line("y"), z: line("z") };
  } else if (contacts.length) {
    const all: readonly Vector[] = contacts.flatMap(
      (contact) => contact.corners,
    );
    const { x, y, z }: Vector = V.mean(all);
    gather({ x: [x], y: [y], z: [z] }, 1);
    for (const contact of contacts)
      if (contact.moves)
      gather(cutLevelCurve(contact.moves, span, turn), contact.corners.length / all.length);
  } else for (const way of ways) gather(way, 1 / ways.length);

  const read = ({ x, y, z }: ILevelPolynomials, at: number): Vector => ({
    x: readPolynomial(x, at),
    y: readPolynomial(y, at),
    z: readPolynomial(z, at),
  });
  const arms: readonly (readonly Vector[])[] = READ.map((part) => [...corners(part * time), ...ways.map((
    way,
  ) => read(way, part * time))]
    .map((place) => V.subtract(place, read(about, part * time))));
  return {
    about,
    moving: turns || contacts.some(({ slid }) => slid.length > 0) || arms.some((
      own,
    ) => own.some((
      arm,
      index,
    ) => V.distance(arm, arms[0]![index]!) > FIXED * length)),
  };
}
