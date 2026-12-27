import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuadraticRow,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FRICTION_EDGES } from "../mass-movement/FRICTION_EDGES";
import { prepareRing } from "../mass-movement/prepareRing";
import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IForceContact } from "./IForceContact";
import type { IForceSystem } from "./IForceSystem";
import type { IGearTie } from "./IGearTie";
import type { IWeighedBody } from "./IWeighedBody";
import { carriesLink } from "./carriesLink";
import { loadCoordinates } from "./loadCoordinates";

const WAYS: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Find the least share of their strength with which all coordinates of a body can bear a
 * motion, whatever its contacts then do.
 *
 * The unknowns are that share, the force of each corner and what each coupling passes on. Every
 * body of the system is in balance, no coordinate gives more than the share of its strength, and
 * each force stays within its friction and its limits.
 *
 * @param ties What the couplings of the first body pass on between its coordinates.
 * @returns The share where the pyramid of friction encloses the cone, which is never too great, and
 *   that where the cone encloses it, which is never too small. It is infinite where no forces within
 *   the inner pyramid bear the motion, and `null` stands for both where none within the outer one do.
 */
export function leastShare(
  { members, fixed, contacts }: IForceSystem,
  strengths: readonly ICoordinateStrength[],
  ties: readonly IGearTie[],
): { readonly least: number; readonly most: number } | null {
  const { cross, dot, length, subtract } = AutoMovieGeometryVector3;
  const columns: IColumn[] = [];
  const owned: readonly (readonly IColumn[])[] = contacts.map(
    ({ contact, sides, turns }) => {
      const add = (point: IAutoMovieVector3, asMoment: boolean): IColumn => {
        const column: IColumn = {
          at: 1 + 3 * columns.length,
          point,
          turns: asMoment,
          sides,
        };
        columns.push(column);
        return column;
      };
      const forces: readonly IColumn[] = contact.corners.map((corner) =>
        add(corner, false),
      );
      if (turns) add(contact.corners[0]!, true);
      return forces;
    },
  );
  if (columns.length === 0) return null;
  const needs = members.map((member) =>
    loadCoordinates(member, member.wrenches),
  );
  const size: number = Math.max(...members.map(({ wrenches }) => wrenches.reduce((
    sum,
    { force },
  ) => sum + length(force), 0))) ||
    1;
  const rows: IAutoMovieQuadraticRow[] = [
    { indices: [0], weights: [1], lower: 0, upper: null },
  ];

  /** What the unknowns give to a link of a body and all that hangs on it along a way, or about it through a point. */
  const sum = (
    member: number,
    carrier: number,
    way: IAutoMovieVector3,
    about: IAutoMovieVector3 | null,
  ): ITerms => {
    const terms: ITerms = { indices: [], weights: [] };
    const { moved, rig } = members[member]!;
    for (const { at, point, turns, sides } of columns)
      for (const { member: owner, link, factor } of sides) {
        if (
          owner !== member ||
          !carriesLink(rig, moved.parted, carrier, link) ||
          (turns &&
          !about)
        )
          continue;
        const { x, y, z } = about && !turns
          ? cross(way, subtract(point, about))
          : way;
        terms.indices.push(at, at + 1, at + 2);
        terms.weights.push(factor * x, factor * y, factor * z);
      }
    return terms;
  };

  for (const [number, { centre }] of members.entries()) {
    if (fixed[number]) continue;
    const { force, moment } = needs[number]!.root;
    for (const way of WAYS)
      for (const [need, about] of [[force, null], [moment, centre]] as const) {
        const value: number = dot(need, way) / size;
        rows.push({
          ...sum(number, 0, way, about),
          lower: value,
          upper: value,
        });
      }
  }

  const [own]: readonly IWeighedBody[] = members;
  for (const { coordinate, raising, lowering } of strengths) {
    const { axis, point, slides } = own!.moved.freedoms[coordinate]!;
    const { link } = own!.rig.coordinates[coordinate]!;
    const { indices, weights } = sum(0, link, axis, slides ? null : point);
    for (const [tie, { coordinates, factors }] of ties.entries())
      for (const [term, one] of coordinates.entries())
        if (one === coordinate) {
          indices.push(1 + 3 * columns.length + tie);
          weights.push(factors[term]!);
        }
    const load: number = needs[0]!.loads[coordinate]! / size;
    // The joint gives what its branch needs less what the contacts and the couplings give there.
    rows.push(
      {
        indices: [0, ...indices],
        weights: [-raising / size, ...weights.map((one) => -one)],
        lower: null,
        upper: -load,
      },
      {
        indices: [0, ...indices],
        weights: [-lowering / size, ...weights],
        lower: null,
        upper: load,
      },
    );
  }

  // The two pyramids differ in these rows alone.
  const rubbing: { readonly row: number; readonly at: number; readonly turned: IAutoMovieQuaternion; readonly friction: number; readonly held: number }[] = [];
  for (
    const [index, { contact: { force, friction, most, normal, pull } }] of
    contacts.entries()
  ) {
    if (!normal) continue;
    const corners: readonly IColumn[] = owned[index]!;
    const held: number = (pull ?? 0) / size;
    if (force !== null || most !== null)
      rows.push({
        indices: corners.flatMap(({ at }) => [at, at + 1, at + 2]),
        weights: corners.flatMap(() => [normal.x, normal.y, normal.z]),
        lower: force === null ? null : force / size,
        upper: (force ?? most)! / size,
      });
    const turned: IAutoMovieQuaternion = AutoMovieGeometryRotationOperations.shortestArcBetween(
      { x: 0, y: 1, z: 0 },
      normal,
    );
    for (const { at } of corners) {
      rows.push({
        indices: [at, at + 1, at + 2],
        weights: [-normal.x, -normal.y, -normal.z],
        lower: null,
        upper: held,
      });
      if (friction === Infinity) continue;
      rubbing.push({
        row: rows.length,
        at,
        turned,
        friction: friction ?? 0,
        held,
      });
      rows.length += EDGES.length;
    }
  }
  const count: number = 1 + 3 * columns.length + ties.length;
  const least: number | null = solve(1);
  return least === null
    ? null
    : { least, most: Math.max(least, solve(INNER) ?? Infinity) };

  /** Solve with a part of the friction of each contact. */
  function solve(part: number): number | null {
    for (const { row, at, turned, friction, held } of rubbing) {
      const slope: number = friction * part;
      for (const [edge, { cos, sin }] of EDGES.entries()) {
        const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
          turned,
          { x: cos, y: -slope, z: sin },
        );
        rows[row +
          edge] =
          { indices: [at, at + 1, at + 2], weights: [x, y, z], lower: null, upper: slope * held };
      }
    }
    const { primal, status } = AutoMovieGeometryMath.solveQuadraticProgram({
      diagonal: Array.from({ length: count }, (_, index) => (index === 0
        ? 2
        : 0)),
      linear: new Array<number>(count).fill(0),
      rows,
    });
    return status === 1 ? Math.max(0, primal[0]!) : null;
  }
}

/** The directions of the sides of a pyramid of friction. */
const EDGES: ReturnType<typeof prepareRing> = prepareRing(FRICTION_EDGES);

/** Part of a slope with which the pyramid lies within its cone. */
const INNER: number = AutoMovieGeometryMath.cos(Math.PI / FRICTION_EDGES);

/** Three unknown numbers: a force at a point, or a moment. */
interface IColumn {
  readonly at: number;
  readonly point: IAutoMovieVector3;
  readonly turns: boolean;
  readonly sides: IForceContact["sides"];
}

/** Products of the unknowns with factors. */
interface ITerms {
  readonly indices: number[];
  readonly weights: number[];
}
