import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMass,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IClosedMass } from "./IClosedMass";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelNumbers } from "./ILevelNumbers";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";
import type { IMassTrace } from "./IMassTrace";
import type { IPlacedLoad } from "./IPlacedLoad";
import type { IWrittenPiece } from "./IWrittenPiece";
import { closeMassPiece } from "./closeMassPiece";
import { cutLevelCurve } from "./cutLevelCurve";
import { fitLevelCubic } from "./fitLevelCubic";
import { hasClosedMass } from "./hasClosedMass";
import { leaveLevelNumbers } from "./leaveLevelNumbers";
import { proveContactForce } from "./proveContactForce";
import { readLevelNumbers } from "./readLevelNumbers";
import { readPolynomial } from "./readPolynomial";
import { sharePieceLoad } from "./sharePieceLoad";
import { traceMassPiece } from "./traceMassPiece";
import { turnMassForces } from "./turnMassForces";

/** Part of the tolerance that a cubic may take. */
const PART: number = 1 / 8;

const NONE: Vector = { x: 0, y: 0, z: 0 };

/** Places in a span and their weights, by which a polynomial of degree 5 is summed exactly. */
const GAUSS: readonly (readonly [at: number, weight: number])[] = [
  [0.5 - Math.sqrt(0.15), 5 / 18],
  [0.5, 8 / 18],
  [0.5 + Math.sqrt(0.15), 5 / 18],
];

/**
 * Write a piece of a movement as records of six numbers, with the load of each contact.
 *
 * A piece of constant height is exact. Everything else is a cubic with the values and
 * rates of both ends, halved until its middle is near enough: the place by a part of the
 * tolerance, and a force by what moves the press point by the tolerance. The middle is
 * where such a cubic errs most. Before a record is given the force of its contacts is
 * shown to lie within their friction at every second.
 *
 * @param begin Place and speed along x and place and speed along z at its begin.
 * @param turning Angular momentum at its begin in level axes, for a flight.
 * @returns `null` where a force leaves the friction, or contacts cannot share it by forces of
 *   one direction. A flight always has an answer.
 */
export function writeMassPiece(
  group: ILevelGroup,
  bodies: Int32Array,
  level: IMassLevel,
  index: number,
  begin: readonly number[],
  turning: Vector | null,
  scale: number,
  tolerance: number,
): IWrittenPiece | null {
  const { turn, set, phases } = group;
  const piece: IMassPiece = level.pieces[index]!;
  const { source } = phases[piece.phase]!;
  const trace: (at: number) => IMassTrace = traceMassPiece(level, index, begin);
  const still: boolean = level.steps[index]!(piece.length).place[1] === 0;
  const exact: boolean = !still &&
    hasClosedMass(piece) &&
    piece.carry[0]! / piece.arm[0]! > 0;
  const bounds = level.bounds[index]!;
  const share = bounds && sharePieceLoad(group, piece, bounds, trace, scale);
  if (bounds && !share) return null;
  const weight: number = piece.mass * group.gravity;
  const lever = (at: number): number => Math.abs(readPolynomial(piece.arm, at)) /
    piece.mass;
  const near = (one: Vector, other: Vector, most: number): boolean => V.distance(one, other) <=
    most;
  const spin = (at: number): Vector => turnMassForces(
    group,
    piece,
    at,
    trace(at).place,
  );
  const spins: boolean = source.applied.some(({ at, moment }) => at || moment);

  const records: IAutoMovieResolvedMass[] = [];
  const spans: [from: number, to: number][] = [[0, piece.length]];
  let turned: Vector | null = turning;
  while (spans.length) {
    const [from, to]: readonly [number, number] = spans.pop()!;
    const long: number = to - from;
    const half: number = long / 2;
    const [a, m, b]: readonly [IMassTrace, IMassTrace, IMassTrace] = [
      trace(from),
      trace(from + half),
      trace(to),
    ];
    const closed: IClosedMass | undefined = exact
      ? closeMassPiece(level, index, begin, from)
      : undefined;
    const rate: number = closed?.rate ?? 0;
    const place: ILevelNumbers = closed?.place ??
      fitLevelCubic(a.place, a.speed, b.place, b.speed, long);
    let fits: boolean = !!closed ||
      near(readLevelNumbers(place, 0, half), m.place, PART * tolerance);

    const whole: ILevelNumbers = closed?.force ??
      fitLevelCubic(a.force, a.rate, b.force, b.rate, long);
    // An error of the force counts by how far it moves the place where the load presses.
    const loose: number = piece.bears
      ? (tolerance * (m.force.y || weight)) / lever(from + half)
      : Infinity;
    fits &&= near(readLevelNumbers(whole, rate, half), m.force, loose);
    const loads: IAutoMovieResolvedMass.ILoad[] = [];
    if (share) {
      const [first, middle, last]: readonly (readonly IPlacedLoad[])[] = [
        share(from, a),
        share(from + half, m),
        share(to, b),
      ];
      for (const [number, start] of first!.entries()) {
        const [mid, stop]: readonly [IPlacedLoad, IPlacedLoad] = [
          middle![number]!,
          last![number]!,
        ];
        const change = (
          { part, rate: grows }: IPlacedLoad,
          { force, rate: moves }: IMassTrace,
        ): Vector => V.addScaled(V.scale(moves, part), force, grows);
        const alone: boolean = first!.length === 1;
        const force: ILevelNumbers = alone
          ? whole
          : fitLevelCubic(
              V.scale(a.force, start.part),
              change(start, a),
              V.scale(b.force, stop.part),
              change(stop, b),
              long,
            );
        const point: ILevelNumbers = fitLevelCubic(
          start.point,
          start.slide,
          stop.point,
          stop.slide,
          long,
        );
        fits &&=
          (alone ||
          near(readLevelNumbers(force, 0, half), V.scale(m.force, mid.part), loose)) && near(readLevelNumbers(point, 0, half), mid.point, tolerance);
        loads.push({
          relation: start.contact.relation,
          force: leaveLevelNumbers(force, turn),
          point: leaveLevelNumbers(point, turn, set),
          moment: null,
        });
      }
      if (
        fits &&
        !proveContactForce(whole, rate, long, first!.map((
        { contact },
      ) => contact), weight)
      )
        return null;
    }

    let own: ILevelNumbers | null = null;
    let next: Vector | null = turned;
    if (turned && !piece.bears) {
      const sum = (length: number): Vector => (spins
        ? GAUSS.reduce(
            (total, [part, share]) =>
              V.addScaled(total, spin(from + part * length), share * length),
            turned!,
          )
        : turned!);
      next = sum(long);
      own =
        fitLevelCubic(turned, spins ? spin(from) : NONE, next, spins ? spin(to) : NONE, long);
      fits &&=
        near(readLevelNumbers(own, 0, half), sum(half), tolerance * piece.mass * (scale / Math.max(long, piece.length)));
    }
    if (piece.bears && source.inner) {
      const { x, y, z }: ILevelPolynomials = cutLevelCurve(
        source.inner,
        { begin: piece.begin + from, end: piece.begin + to },
        turn,
      );
      own = { x: [...x, 0, 0], y: [...y, 0, 0], z: [...z, 0, 0] };
    }
    if (!fits) {
      spans.push([from + half, to], [from, from + half]);
      continue;
    }
    turned = next;
    records.push({
      bodies,
      phase: source.phase,
      interval: { start: piece.begin + from, end: piece.begin + to },
      mass: piece.mass,
      rate,
      centre: leaveLevelNumbers(place, turn, set),
      turning: own && leaveLevelNumbers(own, turn),
      loads,
    });
  }
  const { place, speed }: IMassTrace = trace(piece.length);
  return {
    records,
    state: [place.x, speed.x, place.z, speed.z],
    turning: turned,
  };
}
