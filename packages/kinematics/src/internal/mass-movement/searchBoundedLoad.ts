import {
  AutoMovieGeometrySparseQuadratic as Quadratic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedReach } from "./IBoundedReach";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IMassCscPlan } from "./IMassCscPlan";
import type { IMassSolution } from "./IMassSolution";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { prepareMassCsc } from "./prepareMassCsc";

/**
 * Prepare the search for the farthest place of a force that contacts with limits can bear.
 *
 * The unknowns are the force of each corner (reduced to one scalar normal magnitude for
 * provably frictionless non-sliding contacts) and the place of the line of the whole force on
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
  question: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: Vector,
  length: number,
  farthest: number,
  witnesses: boolean = true,
): (x: number, z: number) => IBoundedReach {
  const system: IBoundedSystem | null = buildBoundedSystem(
    question,
    about,
    length,
    farthest,
  );
  if (system === null)
    return (): IBoundedReach => ({
      type: "stalled",
      place: { x: 0, z: 0, bearers: [] },
    });
  const count: number = system.columns;
  const start: number[] = new Array<number>(count + 1);
  const index: number[] = new Array<number>(count);
  const value: number[] = new Array<number>(count).fill(0);
  for (let col: number = 0; col < count; ++col) {
    start[col] = col;
    index[col] = col;
  }
  start[count] = count;
  const hessian: Quadratic.IMatrix = {
    rows: count,
    columns: count,
    start,
    index,
    value,
  };
  const csc: IMassCscPlan = prepareMassCsc(
    system.rows,
    count,
    system.entryRows,
    system.entryCols,
    system.entryVals,
    system.entryCount,
  );
  const prepared: Quadratic.IPrepared = Quadratic.prepare({
    hessian,
    constraints: csc.matrix,
  });
  const linear: number[] = new Array<number>(count).fill(0);
  const { units, lower, upper, corners, size } = system;
  const { contacts } = question;

  return (x: number, z: number): IBoundedReach => {
    linear[0] = -x;
    linear[1] = -z;
    const result: Quadratic.IResult = prepared.solve({
      hessian,
      linear,
      constraints: csc.matrix,
      lower,
      upper,
    });
    if (!result.success) {
      const type: IMassSolution["type"] = result.errors.some(
        ({ quadraticStatus }) => quadraticStatus === "infeasible",
      )
        ? "none"
        : "stalled";
      return { type, place: { x: 0, z: 0, bearers: [] } };
    }
    const raw: readonly number[] = result.value.x;
    const xPos: number = raw[0]! * units[0]!;
    const zPos: number = raw[1]! * units[1]!;
    if (!witnesses)
      return { type: "solved", place: { x: xPos, z: zPos, bearers: [] } };
    const values: Float64Array = new Float64Array(count);
    for (let unknown: number = 0; unknown < count; ++unknown)
      values[unknown] = raw[unknown]! * units[unknown]!;
    const bearers: readonly number[] = contacts.flatMap((_, contact) =>
      corners.some((one) => {
        if (one.contact !== contact) return false;
        const mag: number =
          one.normal !== null
            ? Math.abs(values[one.first]!) * V.length(one.normal)
            : V.length({
                x: values[one.first]!,
                y: values[one.first + 1]!,
                z: values[one.first + 2]!,
              });
        return mag > LOADED * size;
      })
        ? [contact]
        : [],
    );
    return { type: "solved", place: { x: xPos, z: zPos, bearers } };
  };
}

/** Share of the whole force below which a contact counts as unloaded, as the program rounds. */
const LOADED: number = 1e-6;
