import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";

const AXES: readonly ["x", "y", "z"] = ["x", "y", "z"];
const TURNS: readonly ["turnX", "turnY", "turnZ"] = ["turnX", "turnY", "turnZ"];

/**
 * Bound the way of a root by the length of a limb whose end shall have a place.
 *
 * The slope of a bent joint says that the limb goes on growing, and at full stretch it says nothing. So by the
 * rows of the place alone a step takes the root beyond the limb and turns the joint through its straight pose.
 * The same holds where the limb is folded as far as it goes. The distance from the first joint to the wanted
 * place has two limits that do not depend on any joint of the limb.
 *
 * Wherever the place is met this holds as well. So it asks for nothing of its own and has next to no weight, and
 * what it misses is told by the rows of the place.
 *
 * @param own All rows that read the place on this pose.
 * @returns `null` where the rows leave the place open.
 */
export function reachRow(
  { freedoms }: Pick<IPoseProblem, "freedoms">,
  scene: IMeasuringScene,
  ask: StatementAsk,
  { placed: { a, b, extent, turned }, from, arm, least, most }: IPoseProblem.ILimb,
  own: readonly IPoseRow[],
): IPoseRow | null {
  const { rotateVector, inverse, multiply, fromAxisAngleVector, DEG2RAD } = AutoMovieGeometryQuaternion;
  const { add, subtract, component, length, dot } = AutoMovieGeometryVector3;
  const rowsOf = (names: readonly string[]): readonly IPoseRow[] | null => {
    const rows: readonly IPoseRow[] = names.flatMap(
      (name) => own.find(({ part, lower, upper }) => part === name && lower === upper) ?? [],
    );
    return rows.length < names.length ? null : rows;
  };
  const places: readonly IPoseRow[] | null = rowsOf(AXES);
  const turns: readonly IPoseRow[] | null = rowsOf(TURNS);
  const isTurned: boolean = length(arm) > 0 || extent !== null;
  if (places === null || (isTurned &&
    (turns === null ||
    turned === null)))
    return null;
  const [outer, inner, jointPlace] = [
    placeFrame(scene.placing, a),
    placeFrame(scene.placing, b),
    placeFrame(scene.placing, from, true),
  ];
  if (!outer.success || !inner.success || !jointPlace.success) return null;

  const base = outer.value.at;
  const local: IAutoMovieVector3 = rotateVector(
    inverse(base.rotation),
    subtract(inner.value.at.position, base.position),
  );
  const [x, y, z] = places.map(({ value, lower, tolerance }, axis): number =>
    (axis === 1 && extent !== null ? value : component(local, axis)) + lower * tolerance);
  let wanted: IAutoMovieVector3 = { x: x!, y: y!, z: z! };
  if (isTurned) {
    const [u, v, w] = turns!.map(
      ({ value, lower, tolerance }): number => (value + lower * tolerance) * DEG2RAD,
    );
    const attitude: IAutoMovieQuaternion = multiply(
      fromAxisAngleVector({ x: u!, y: v!, z: w! }),
      turned!,
    );
    // A surface with a height stands on its lowest point.
    const lift: number | null = extent === null ? 0 : liftOf(ask, attitude);
    if (lift === null) return null;
    wanted =
      add(add(wanted, { x: 0, y: lift, z: 0 }), rotateVector(attitude, arm));
  }
  const way: IAutoMovieVector3 = subtract(
    add(base.position, rotateVector(base.rotation, wanted)),
    jointPlace.value.at.position,
  );
  const far: number = length(way);
  // No single step comes to either end from here. A place at the first joint itself gives no direction.
  if (far === 0 || (far <= NEAR * most && NEAR * far >= least)) return null;

  const joint = moveFrameColumns(scene, from);
  if (!joint.success) return null;
  const { tolerance, statement } = places[0]!;
  const { columns } = joint.value;
  const count: number = freedoms.length + 1;
  return {
    statement: -1,
    pair: -1,
    part: `reach ${statement}/${b.type === "fixed" ? `${b.body}/${b.link}` : ""}`,
    limit: null,
    implied: true,
    value: far,
    unit: "m",
    tolerance,
    weight: WEIGHT,
    lower: (least - far) / tolerance,
    upper: (most - far) / tolerance,
    change: Float64Array.from(freedoms, ({ scale }, unknown): number =>
      (-dot(way, { x: columns[unknown]!, y: columns[count + unknown]!, z: columns[2 * count + unknown]! }) * scale) / (far * tolerance)),
    along: null,
    rate: 0,
    drift: null,
  };
}

/** How high the origin of a surface stands over the plane under its lowest point, or `null` where that is no flat plane. */
function liftOf(
  ask: StatementAsk,
  attitude: IAutoMovieQuaternion,
): number | null {
  const height = ask.type === "hold" ? ask.surfaces?.height : null;
  if (!height || height.touch !== null || height.over.disc !== null)
    return null;
  const { points, radius } = height.over;
  return radius - points.reduce((least: number, point): number =>
    Math.min(least, AutoMovieGeometryQuaternion.rotateVector(attitude, point).y), Infinity);
}

/** Part of a limit within which no single step comes to the end of a limb. */
const NEAR: number = 0.5;

/** Weight beside the rows of the place itself, so that it does not count what they miss twice. */
const WEIGHT: number = 1e-6;
