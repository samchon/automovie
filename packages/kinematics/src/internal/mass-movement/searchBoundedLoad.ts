import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadPlace } from "./ILoadPlace";
import type { IMassRow } from "./IMassRow";
import type { IMassSolution } from "./IMassSolution";
import { solveMassProgram } from "./solveMassProgram";
import { stateContactRows } from "./stateContactRows";

/**
 * Prepare the search for the farthest place of a force that contacts with limits can bear.
 *
 * The unknowns are the force of each corner and the place of the line of the whole force on
 * the level plane. Force and moment of the corners equal those of the whole force on its
 * line with its twist. All of it is linear, so the farthest place in a direction is a linear
 * program. The friction cones are pyramids inside the round ones, so no force is counted
 * that friction cannot give.
 *
 * @param about A point of the level plane.
 * @param length Size of the contacts, metres.
 * @param farthest Greatest distance from `about` along each axis at which is searched, metres.
 * @returns Finds the place, told from `about`, that lies farthest along a level direction.
 * @reference Bretl and Lall, Testing Static Equilibrium for Legged Robots, IEEE Transactions
 *   on Robotics 24(4), 2008: the farthest place in a direction is a convex program, and such
 *   places outline the region.
 */
export function searchBoundedLoad(
  { contacts, force, twist }: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: Vector,
  length: number,
  farthest: number,
): (x: number, z: number) => IReach {
  const size: number = V.length(force);
  const along: Vector = V.scale(force, 1 / size);
  const units: number[] = [length, length];
  const rows: IMassRow[] = [
    { on: [[0, 1]], lower: -farthest, upper: farthest, unit: length },
    { on: [[1, 1]], lower: -farthest, upper: farthest, unit: length },
  ];
  const corners: { readonly first: number; readonly arm: Vector; readonly contact: number }[] = [];
  for (const [index, contact] of contacts.entries()) {
    const firsts: readonly number[] = contact.corners.map((corner) => {
      const first: number = units.push(size, size, size) - 3;
      corners.push({ first, arm: V.subtract(corner, about), contact: index });
      return first;
    });
    const shared: boolean = !!contact.normal &&
      !!contact.pull &&
      contact.pull < Infinity &&
      firsts.length > 1;
    const parts: readonly number[] | null = shared
      ? firsts.map(() => units.push(1) - 1)
      : null;
    rows.push(...stateContactRows(contact, firsts, parts, size, true));
    if (contact.share !== null)
      rows.push({
        on: firsts.flatMap((first) => [[first, along.x], [first + 1, along.y], [first + 2, along.z]] as const),
        lower: contact.share * size, upper: contact.share * size, unit: size,
      });
  }
  // The moment of the whole force at the place `(x, 0, z)` stands on the other side of each row.
  const levers: readonly (readonly [x: number, z: number])[] = [
    [0, force.y],
    [force.z, -force.x],
    [-force.y, 0],
  ];
  for (
    const [row, axis] of
    [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].entries()
  ) {
    const sum = (
      way: (arm: Vector) => Vector,
    ): readonly (readonly [number, number])[] => corners.flatMap(
      ({ first, arm }) => {
        const { x, y, z }: Vector = way(arm);
        return [[first, x], [first + 1, y], [first + 2, z]] as const;
      },
    );
    const [pushed, turned]: readonly [number, number] = [
      V.dot(force, axis),
      twist * V.dot(along, axis),
    ];
    const [x, z]: readonly [number, number] = levers[row]!;
    rows.push({
      on: sum(() => axis),
      lower: pushed,
      upper: pushed,
      unit: size,
    });
    rows.push({
      on: [...sum((arm) => V.cross(axis, arm)), [0, x], [1, z]],
      lower: turned,
      upper: turned,
      unit: size * length,
    });
  }

  return (x, z) => {
    const { type, values }: IMassSolution = solveMassProgram(
      { units, size: 1, rows, squares: [] },
      units.map((_, unknown) => (unknown === 0 ? -x : unknown === 1 ? -z : 0)),
    );
    if (type !== "solved") return { type, place: { x: 0, z: 0, bearers: [] } };
    const bearers: readonly number[] = contacts.flatMap((_, contact) =>
      (corners.some((one) => one.contact === contact && lengthOf([0, 1, 2].map((
        axis,
      ) => values[one.first + axis]!)) > LOADED * size) ? [contact] : []));
    return { type, place: { x: values[0]!, z: values[1]!, bearers } };
  };
}

/** Share of the whole force below which a contact counts as unloaded, as the program rounds. */
const LOADED: number = 1e-6;

/** The farthest place in a direction, or how the search ended. */
interface IReach {
  readonly type: IMassSolution["type"];
  readonly place: ILoadPlace;
}
