import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanNativeGirthClosureSolve } from "../../calibration/native-girth-closure/humanNativeGirthClosureSolve";
import { humanConicSectionBilateral } from "../../conic/conic-section/humanConicSectionBilateral";
import { humanConicSectionBoundedShoulder } from "../../conic/conic-section/humanConicSectionBoundedShoulder";
import { humanConicSectionClamp } from "../../conic/conic-section/humanConicSectionClamp";
import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { humanConicSectionPrepare } from "../../conic/conic-section/humanConicSectionPrepare";
import type { IHumanTrunkArcPair } from "./IHumanTrunkArcPair";
import type { IHumanTrunkSide } from "./IHumanTrunkSide";
import type { IHumanTrunkWall } from "./IHumanTrunkWall";

/**
 * Compile a measured tape envelope into the native eight-arc section law.
 *
 * Each quadrant has one nested median. Traverse the positive side from
 * front to back and the negative side from back to front. This reverses
 * the order of both posterior and anterior arc pairs on reflection.
 * A tape adjustment varies fullness only, keeping all contacts fixed.
 * Concave skin detail belongs to the separate reliefs inside the tape.
 */
export function buildHumanTrunkWall(
  input: IHumanTrunkWall,
): Pick<IAutoMovieHumanConicLoft.IFamily, "layout" | "knots" | "values"> {
  const { stations, front, back, positive, negative, girths }: IHumanTrunkWall =
    input;
  const count: number = stations.length;
  if (
    count < 2 ||
    front.length !== count ||
    back.length !== count ||
    (girths !== undefined && girths.length !== count)
  )
    throw new Error("Trunk measurements need one value per station.");
  for (let i: number = 0; i < count; ++i) {
    const station: number = stations[i]!;
    if (
      !Number.isFinite(station) ||
      (i > 0 && !(station > stations[i - 1]!)) ||
      !(front[i]! > 0 && back[i]! < 0 && Number.isFinite(front[i]! - back[i]!))
    )
      throw new RangeError("Invalid trunk station or depth at index " + i);
  }
  function pair(arc: IHumanTrunkArcPair): [number[], number[]] {
    const { axial, lateral, median }: IHumanTrunkArcPair = arc;
    if (
      median.length !== count ||
      !median.every((v: number): boolean => humanConicSectionClamp(v) === v)
    )
      throw new RangeError("Invalid trunk median fullness.");
    function shoulder(column: readonly number[]): number[] {
      if (
        column.length !== count ||
        !column.every(
          (v: number): boolean => humanConicSectionBoundedShoulder(v, 0) === v,
        )
      )
        throw new RangeError("Invalid trunk conic shoulder.");
      return [...column];
    }
    const first: number[] = shoulder(axial);
    return [first, lateral === "equal" ? [...first] : shoulder(lateral)];
  }
  function validate(side: IHumanTrunkSide): void {
    if (side.contact.length !== count || side.reach.length !== count)
      throw new Error("Incomplete lateral trunk measurements.");
    for (let i: number = 0; i < count; ++i)
      if (
        !(side.reach[i]! > 0 && Number.isFinite(side.reach[i]!)) ||
        !(side.contact[i]! > back[i]! && side.contact[i]! < front[i]!)
      )
        throw new RangeError("Invalid lateral trunk contact at index " + i);
  }

  validate(positive);
  const layout: IAutoMovieHumanConicSection.ILayout =
    negative === "mirror" ? humanConicSectionBilateral(1) : humanConicSectionLimb(1);
  const values: number[][] = [[...front]];
  if (negative !== "mirror") values.push(new Array(count).fill(0));
  values.push(
    [...positive.front.median],
    [...positive.contact],
    [...positive.reach],
    [...positive.back.median],
    [...back],
  );
  if (negative !== "mirror") {
    validate(negative);
    values.push(
      new Array(count).fill(0),
      [...negative.back.median],
      [...negative.contact],
      negative.reach.map((v: number): number => -v),
      [...negative.front.median],
    );
  }
  values.push(...pair(positive.front), ...pair(positive.back).reverse());
  if (negative !== "mirror")
    values.push(...pair(negative.back), ...pair(negative.front).reverse());

  // The four-guide kernel limits extreme corner offsets. A moved contact
  // would invalidate an admitted caliper even if its tape length closed.
  if (negative !== "mirror" || girths !== undefined) {
    const prepare: ReturnType<typeof humanConicSectionPrepare> =
      humanConicSectionPrepare(layout);
    for (let i: number = 0; i < count; ++i) {
      const fields: number[] = values.map((row: number[]): number => row[i]!);
      if (negative !== "mirror") {
        const points: IAutoMovieHumanConicSection.IChain["input"]["points"] =
          prepare(fields).input.points;
        if (
          points[2]![0] !== positive.contact[i] ||
          points[6]![0] !== negative.contact[i]
        )
          throw new RangeError("Clipped trunk contact at station " + stations[i]);
      }
      const girth: number | null | undefined = girths?.[i];
      if (girth === undefined || girth === null) continue;
      if (!(girth > 0 && Number.isFinite(girth)))
        throw new RangeError("Invalid trunk girth at station " + stations[i]);
      const closed: readonly number[] = humanNativeGirthClosureSolve(
        fields,
        layout,
        girth,
      ).values;
      for (let k: number = 0; k < values.length; ++k)
        values[k]![i] = closed[k]!;
    }
  }
  return { layout, knots: [...stations], values };
}
