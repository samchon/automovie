import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedMass, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { HeldCones } from "./HeldCones";
import type { IContactLoad } from "./IContactLoad";
import type { IHeldForces } from "./IHeldForces";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelNumbers } from "./ILevelNumbers";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import { cutLevelCurve } from "./cutLevelCurve";
import { leaveLevelNumbers } from "./leaveLevelNumbers";
import { listPieceUnknowns } from "./listPieceUnknowns";
import { readHeldForces } from "./readHeldForces";
import { shareHeldLoad } from "./shareHeldLoad";
import { shiftPolynomial } from "./shiftPolynomial";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/** Part of a cell below which it is halved no further. */
const SHORTEST: number = AutoMovieGeometryMath.pow(2, -10);

/** A load at one second. */
interface ILoad extends IContactLoad {
  readonly relation: number;

  /** Whether it gives a moment beside its force. */
  readonly turns: boolean;
}

/**
 * Write a cell of all groups that something bears in it, with the load of each relation.
 *
 * The centre is the solved cubic itself. The loads are straight between both ends of a
 * record, and records are halved until force and moment of all loads together fit the
 * balance at the middle: the moment by what moves the place of the load by the tolerance.
 * All groups are halved together, so a hold has the same force on both of its sides at every
 * second.
 *
 * How contacts share a load can change at once, for example where they begin to push against
 * each other. In the shortest record a load then stays at its first point, with the rest of
 * its moment beside it, so force and moment stay right.
 *
 * @param beyond Whether the contacts may have to give more than they can.
 * @returns The records of each group, empty where nothing bears it.
 */
export function writeHeldCell(
  model: IHeldModel,
  cones: HeldCones,
  values: readonly number[],
  cell: number,
  bodies: readonly Int32Array[],
  tolerance: number,
  beyond: boolean,
): readonly (readonly IAutoMovieResolvedMass[])[] {
  const { groups, size: { length } } = model;
  const records: IAutoMovieResolvedMass[][] = groups.map(() => []);
  const own = groups.flatMap(({ pieces }, group) => {
    const index: number = pieces.findIndex((piece) => piece.cell === cell && piece.bears && !piece.rest);
    return index < 0 ? [] : [{ group, index, piece: pieces[index]!, read: readHeldForces(model, group, index, values) }];
  });
  const [any] = own;
  if (!any) return records;
  const h: number = any.piece.end - any.piece.begin;

  function load({ group, index, piece }: (typeof own)[number], forces: IHeldForces, at: number): readonly ILoad[] {
    const side: IHeldPiece.ISide | null = at === 0 ? piece.sides[0] : at === h ? piece.sides[1] : null;
    const unit: number = groups[group]!.force;
    return [
      ...shareHeldLoad(forces, side, side?.free ? null : cones(group, index, side, at, false), unit, length, tolerance / 100, beyond)
        .map((one, contact) => ({ ...one, relation: forces.contacts[contact]!.relation, turns: V.length(one.moment) > 0 })),
      ...forces.holds.map(({ hold, place, force, moment }) => ({ relation: hold.relation, force, point: place, moment: moment ?? NONE, turns: moment !== null })),
    ];
  }

  const spans: [from: number, to: number][] = [[0, h]];
  while (spans.length) {
    const [from, to]: readonly [number, number] = spans.pop()!;
    const long: number = to - from;
    const middle: number = (from + to) / 2;
    const short: boolean = long <= SHORTEST * h;
    const told = own.map((one) => {
      const begin: readonly ILoad[] = load(one, one.read(from), from);
      const whole: IHeldForces = one.read(middle);
      let end: readonly ILoad[] = load(one, one.read(to), to);
      if (short)
        end = end.map((last, index): ILoad => {
          const { point }: ILoad = begin[index]!;
          return { ...last, point, turns: true, moment: V.add(last.moment, V.cross(V.subtract(last.point, point), last.force)) };
        });
      // Everything that bears the group, about the point of the piece.
      let [force, moment]: [Vector, Vector] = [whole.force, whole.moment];
      for (const { place, force: pushed, moment: turned } of whole.holds) {
        force = V.add(force, pushed);
        moment = V.add(moment, V.add(V.cross(V.subtract(place, whole.about), pushed), turned ?? NONE));
      }
      for (const [index, first] of begin.entries()) {
        const last: ILoad = end[index]!;
        const mean: Vector = V.scale(V.add(first.force, last.force), 1 / 2);
        const arm: Vector = V.subtract(V.scale(V.add(first.point, last.point), 1 / 2), whole.about);
        force = V.subtract(force, mean);
        moment = V.subtract(moment, V.add(V.cross(arm, mean), V.scale(V.add(first.moment, last.moment), 1 / 2)));
      }
      const unit: number = groups[one.group]!.force;
      return { one, begin, end, fits: V.length(force) * length <= tolerance * unit && V.length(moment) <= tolerance * unit };
    });
    if (!short && told.some(({ fits }) => !fits)) {
      spans.push([middle, to], [from, middle]);
      continue;
    }

    for (const { one: { group, index, piece }, begin, end } of told) {
      const { level }: IHeldModel.IGroup = groups[group]!;
      const { turn, set } = level;
      const { source } = level.phases[piece.phase]!;
      const interval = { start: from === 0 ? piece.begin : piece.begin + from, end: to === h ? piece.end : piece.begin + to };
      const [x0, vx, ax, bx, z0, vz, az, bz]: readonly number[] = listPieceUnknowns(groups[group]!, index).map((unknown) => values[unknown]!);
      const place = (at: number, speed: number, first: number, last: number): number[] => pad(shiftPolynomial([at, speed, first / 2, (last - first) / (6 * h)], from));
      const inner: ILevelPolynomials | null = source.inner && cutLevelCurve(source.inner, { begin: interval.start, end: interval.end }, turn);
      const draw = (first: Vector, last: Vector, frame?: ILevelFrame): Float64Array => {
        const line = (axis: "x" | "y" | "z"): number[] => pad([first[axis], (last[axis] - first[axis]) / long]);
        return leaveLevelNumbers({ x: line("x"), y: line("y"), z: line("z") }, turn, frame);
      };
      const centre: ILevelNumbers = { x: place(x0!, vx!, ax!, bx!), y: pad(shiftPolynomial(piece.height, from)), z: place(z0!, vz!, az!, bz!) };
      records[group]!.push({
        bodies: bodies[group]!, phase: source.phase, interval, mass: source.mass, rate: 0,
        centre: leaveLevelNumbers(centre, turn, set),
        turning: inner && leaveLevelNumbers({ x: pad(inner.x), y: pad(inner.y), z: pad(inner.z) }, turn),
        loads: begin.map((first, order) => {
          const last: ILoad = end[order]!;
          return {
            relation: first.relation, force: draw(first.force, last.force), point: draw(first.point, last.point, set),
            moment: first.turns || last.turns ? draw(first.moment, last.moment) : null,
          };
        }),
      });
    }
  }
  return records;
}

/** Write a polynomial as the six numbers of a record. */
function pad(coefficients: readonly number[]): number[] {
  return Array.from({ length: 6 }, (_, order) => coefficients[order] ?? 0);
}
