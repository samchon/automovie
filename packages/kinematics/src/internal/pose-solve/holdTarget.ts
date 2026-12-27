import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { measureHold } from "../statement-measuring/measureHold";

/** Turns a frame to lie on the one that it touches. */
const FACES: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

/**
 * Where one side of a hold has to go while the other one stands.
 *
 * What the hold leaves open stays as it is. Its attitude is told where all three turns are asked for 0. A flat
 * surface over another flat one lies in the plane of its frame then, so the height is that of the frame.
 *
 * @param moving The side that goes.
 * @returns `null` where no place is asked, or where it follows from a round surface or from a missing pose.
 */
export function holdTarget(
  scene: IMeasuringScene,
  ask: Extract<StatementAsk, { readonly type: "hold" }>,
  moving: "a" | "b",
): IHoldTarget | null {
  const { surfaces } = ask;
  if (surfaces !== null && (surfaces.rolls !== null || (surfaces.height !== null &&
    (surfaces.height.touch !== null ||
      !surfaces.height.over.flat ||
      surfaces.height.over.points.some((
      { y },
    ) => y !== 0)))))
    return null;
  const rows: ReadonlyMap<string | null, IComparedRow> = new Map(
    measureHold(scene, ask, -1, []).map((row) => [row.part, row]),
  );
  const [first, second] = [
    placeFrame(scene.placing, ask.a),
    placeFrame(scene.placing, ask.b),
  ];
  if (
    !first.success ||
    !second.success ||
    !(["x", "y", "z"] as const).some((
    part,
  ) => rows.has(part))
  )
    return null;
  const [a, b] = [first.value.at, second.value.at];
  const bounded = (
    { asked: { least, most } }: IComparedRow,
    value: number,
  ): number => Math.min(most, Math.max(least, value));

  const isTurned: boolean = (["turnX", "turnY", "turnZ"] as const).every(
    (part) => rows.has(part) && bounded(rows.get(part)!, 0) === 0,
  );
  // A tilted surface is as high as its lowest corner, which its frame does not show.
  if (surfaces !== null && surfaces.height !== null && !isTurned) return null;
  const facing: IAutoMovieQuaternion = surfaces === null
    ? { x: 0, y: 0, z: 0, w: 1 }
    : FACES;
  const rotation: IAutoMovieQuaternion | null = !isTurned
    ? null
    : moving === "b"
      ? Q.multiply(a.rotation, Q.inverse(facing))
      : Q.multiply(b.rotation, facing);

  const base: IAutoMovieQuaternion = moving === "b" || rotation === null
    ? a.rotation
    : rotation;
  const relative: Vector = Q.rotateVector(
    Q.inverse(a.rotation),
    V.subtract(b.position, a.position),
  );
  const place = (part: "x" | "y" | "z"): number => {
    const row: IComparedRow | undefined = rows.get(part);
    return row === undefined
      ? relative[part]
      : part === "y" && surfaces !== null
        ? bounded(row, row.value)
        : relative[part] + bounded(row, row.value) - row.value;
  };
  const offset: Vector = Q.rotateVector(base, {
    x: place("x"),
    y: place("y"),
    z: place("z"),
  });
  return {
    position: moving === "b"
      ? V.add(a.position, offset)
      : V.subtract(b.position, offset),
    rotation,
  };
}

/** A place and, where it is asked whole, an attitude in the world. */
interface IHoldTarget {
  readonly position: Vector;
  readonly rotation: IAutoMovieQuaternion | null;
}
