import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelContact } from "./ILevelContact";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassPiece } from "./IMassPiece";
import type { IMassPress } from "./IMassPress";
import type { IMassTrace } from "./IMassTrace";
import type { IPlacedLoad } from "./IPlacedLoad";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial } from "./derivePolynomial";
import { readPolynomial } from "./readPolynomial";
import { shareMassLoad } from "./shareMassLoad";

/**
 * Share the load of a piece among its contacts.
 *
 * The parts of the corners are found at both ends and go straight from one to the other.
 * So does the press point, and because the parts always sum to 1 and give that point at
 * both ends, they give it in between too. A contact that bears nothing at one end presses
 * at one place all the time.
 *
 * @returns `null` where forces of one direction cannot share it, because the contacts would
 *   have to push against each other.
 */
export function sharePieceLoad(
  { turn, gravity, phases }: ILevelGroup,
  piece: IMassPiece,
  bounds: readonly [IMassPress, IMassPress],
  trace: (at: number) => IMassTrace,
  scale: number,
): Share | null {
  const { length, begin, mass } = piece;
  const contacts: readonly ILevelContact[] = [
    ...bounds[0].contacts,
    ...bounds[1].contacts.filter(({ relation }) => bounds[0].contacts.every((
      one,
    ) => one.relation !== relation)),
  ];
  const ends: ReadonlyMap<number, readonly number[]>[] = [];
  for (const [side, { contacts: bearing, joined }] of bounds.entries()) {
    const { force, point }: IMassTrace = trace(side * length);
    // A force that fades to nothing with its flight has no direction to share along.
    const loaded: boolean = force.y > PRECISION * mass * gravity;
    const open: boolean = joined &&
      bearing.length < phases[piece.phase]!.contacts.length;
    const asked: readonly ILevelContact[] = loaded && !open
      ? bearing
      : bearing.map((one) => ({
          ...one,
          share: open ? null : one.share,
          force: null,
          most: loaded ? one.most : null,
        }));
    const parts = shareMassLoad(
      asked,
      loaded ? force : { x: 0, y: 1, z: 0 },
      point,
      scale,
    );
    if (!parts) return null;
    ends.push(
      new Map(bearing.map(({ relation }, index) => [relation, parts[index]!])),
    );
  }
  const [first, last] = [ends[0]!, ends[1]!];
  const span = { begin, end: begin + length };
  const loads = contacts.map((contact) => {
    const home: ILevelContact = phases[piece.phase]!.contacts.find((
      { relation },
    ) => relation === contact.relation)!;
    const corners: readonly Vector[] = contact.corners;
    const none: readonly number[] = corners.map(() => 0);
    const moves: ILevelPolynomials | null = home.moves && cutLevelCurve(home.moves, span, turn);
    const from: number = bounds[0].contacts.includes(contact) ? 0 : length;
    return {
      contact,
      corners,
      moves,
      from,
      parts: [first.get(contact.relation) ?? none, last.get(contact.relation) ?? none] as const,
    };
  });
  return (at, { point }) => {
    const ratio: number = at / length;
    const placed: IPlacedLoad[] = [];
    let sum: Vector = { x: 0, y: 0, z: 0 };
    for (const { contact, corners, moves, from, parts: [a, b] } of loads) {
      const [whole, later]: readonly number[] = [a, b].map((one) =>
        one.reduce((total, part) => total + part, 0),
      );
      if (whole! <= PRECISION && later! <= PRECISION) continue;
      const [low, high]: readonly [number, number] = [whole!, later!];
      const [part, rate]: readonly [number, number] = [
        low + (high - low) * ratio,
        (high - low) / length,
      ];
      const mean = (weights: readonly number[], over: number): Vector => corners.reduce(
        (total, corner, index) =>
          V.addScaled(total, corner, weights[index]! / over),
        { x: 0, y: 0, z: 0 },
      );
      // Beside an end without a load the place is that of the other end.
      const [start, stop]: readonly Vector[] = [
        low > PRECISION ? mean(a, low) : mean(b, high),
        high > PRECISION ? mean(b, high) : mean(a, low),
      ];
      const path: Vector = V.scale(
        V.addScaled(V.scale(start!, low * (1 - ratio)), stop!, high * ratio),
        1 / (part || 1),
      );
      const own: Vector = part ? path : ratio ? stop! : start!;
      const slip: Vector = part
        ? V.scale(
            V.subtract(
              V.subtract(V.scale(stop!, high), V.scale(start!, low)),
              V.scale(own, high - low),
            ),
            1 / (length * part),
          )
        : { x: 0, y: 0, z: 0 };
      const read = (order: 0 | 1, time: number): Vector => {
        if (!moves) return { x: 0, y: 0, z: 0 };
        const [x, y, z] = [moves.x, moves.y, moves.z].map((one) =>
          readPolynomial(order ? derivePolynomial(one) : one, time),
        );
        return { x: x!, y: y!, z: z! };
      };
      const moved: Vector = V.add(own, V.subtract(read(0, at), read(0, from)));
      placed.push({
        contact,
        part,
        rate,
        point: moved,
        slide: V.add(slip, read(1, at)),
      });
      sum = V.addScaled(sum, moved, part);
    }
    // Contacts that move against each other leave the straight line by less than the tolerance.
    const miss: Vector = V.subtract(point, sum);
    return placed.map((one) => ({
      ...one,
      point: {
        x: one.point.x + miss.x,
        y: one.point.y,
        z: one.point.z + miss.z,
      },
    }));
  };
}

/** Precision of a load that comes from a solved movement, as a part of the weight, and of a part of it. */
const PRECISION: number = 1e-7;

type Share = (at: number, trace: IMassTrace) => readonly IPlacedLoad[];
