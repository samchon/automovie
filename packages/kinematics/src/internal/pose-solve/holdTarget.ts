import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { ISurfacesAsk } from "../statement-measuring/ISurfacesAsk";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { chooseTurn } from "../statement-measuring/chooseTurn";
import { meetRound } from "../surface-touch/meetRound";

/** Turns a frame to lie on the one that it touches. */
const FACES: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
const DEGREE: number = 180 / Math.PI;

/**
 * Where one side of a hold has to go while the other one stands.
 *
 * What the hold leaves open stays as it is. A complete rotation vector fixes the relative attitude. A flat
 * surface over another flat one lies in the plane of its frame then, so the height is that of the frame.
 *
 * @param moving The side that goes.
 * @param attitude Whether the caller can use a turn alone without a requested place.
 * @returns `null` where no usable target is asked, or where it follows from a round surface or from a missing pose.
 */
export function holdTarget(
  scene: IMeasuringScene,
  ask: Extract<StatementAsk, { readonly type: "hold" }>,
  moving: "a" | "b",
  attitude: boolean = false,
): IHoldTarget | null {
  const { surfaces, directions } = ask;
  if (
    surfaces !== null &&
    (surfaces.rolls !== null ||
      (surfaces.height !== null &&
        (surfaces.height.touch !== null ||
          !surfaces.height.over.flat ||
          surfaces.height.over.points.some(({ y }) => y !== 0))))
  )
    return null;
  if (
    !attitude &&
    directions[0] === null &&
    directions[1] === null &&
    directions[2] === null
  )
    return null;
  if (
    surfaces !== null &&
    surfaces.height !== null &&
    (directions[3] === null || directions[4] === null || directions[5] === null)
  )
    return null;

  const [first, second] = [
    placeFrame(scene.placing, ask.a),
    placeFrame(scene.placing, ask.b),
  ];
  if (!first.success || !second.success) return null;
  const [a, b] = [first.value.at, second.value.at];

  const keptValues: Map<number, Float64Array | null> = new Map();
  const then = (moment: number): Float64Array | null => {
    if (keptValues.has(moment)) return keptValues.get(moment)!;
    const kept: IMeasuringScene | undefined = scene.kept.get(moment);
    if (kept === undefined) {
      keptValues.set(moment, null);
      return null;
    }
    const cached = scene.heldValues?.get(ask)?.get(kept);
    if (cached !== undefined) {
      keptValues.set(moment, cached.value);
      return cached.value;
    }
    const [ka, kb] = [
      placeFrame(kept.placing, ask.a),
      placeFrame(kept.placing, ask.b),
    ];
    const measured: Float64Array | null = ka.success && kb.success
      ? relativeValues(ka.value.at, kb.value.at, surfaces)
      : null;
    keptValues.set(moment, measured);
    return measured;
  };

  const from: number = surfaces?.from ?? -1;
  const begun: Float64Array | null = from < 0 ? null : then(from);
  const stands: ISurfacesAsk.IStand | null = surfaces?.stands ?? null;
  const origin = (axis: number): number | null =>
    axis === 0 || axis === 2
      ? stands === null
        ? from < 0
          ? 0
          : (begun?.[axis] ?? null)
        : stands.at[axis === 0 ? 0 : 1]
      : 0;
  const asked: (IAskedRange | null)[] = new Array<IAskedRange | null>(6);
  for (let axis: number = 0; axis < 6; ++axis) {
    const direction = directions[axis]!;
    const zero: number | null = origin(axis);
    if (direction === null || zero === null) {
      asked[axis] = null;
      continue;
    }
    if (direction.type !== "kept") {
      asked[axis] = direction;
      continue;
    }
    const kept: Float64Array | null = then(direction.moment);
    asked[axis] = kept === null
      ? null
      : { least: kept[axis]! - zero, most: kept[axis]! - zero, leastRate: 0, mostRate: 0 };
  }
  if (!attitude && asked[0] === null && asked[1] === null && asked[2] === null) return null;

  const bounded = ({ least, most }: IAskedRange, value: number): number =>
    Math.min(most, Math.max(least, value));
  const isTurned: boolean =
    asked[3] !== null &&
    asked[4] !== null &&
    asked[5] !== null &&
    bounded(asked[3], 0) === 0 &&
    bounded(asked[4], 0) === 0 &&
    bounded(asked[5], 0) === 0;
  // A tilted surface is as high as its lowest corner, which its frame does not show.
  if (surfaces !== null && surfaces.height !== null && !isTurned) return null;
  let rotation: IAutoMovieQuaternion | null = null;
  if (isTurned) {
    const facing: IAutoMovieQuaternion = surfaces === null
      ? { x: 0, y: 0, z: 0, w: 1 }
      : FACES;
    rotation = moving === "b"
      ? AutoMovieGeometryQuaternion.multiply(a.rotation, AutoMovieGeometryQuaternion.inverse(facing))
      : AutoMovieGeometryQuaternion.multiply(b.rotation, facing);
  } else if (surfaces === null) {
    // The rotation vector belongs to A's frame. When A moves, remove
    // that relative turn before expressing the offset in the new frame.
    const x = asked[3];
    const y = asked[4];
    const z = asked[5];
    if (x && y && z && x.least === x.most && y.least === y.most && z.least === z.most) {
      const relative = AutoMovieGeometryQuaternion.fromAxisAngleVector({
        x: x.least / DEGREE, y: y.least / DEGREE, z: z.least / DEGREE,
      });
      rotation = moving === "b"
        ? AutoMovieGeometryQuaternion.multiply(a.rotation, relative)
        : AutoMovieGeometryQuaternion.multiply(b.rotation, AutoMovieGeometryQuaternion.inverse(relative));
    }
  }

  if (asked[0] === null && asked[1] === null && asked[2] === null)
    return rotation === null ? null : { position: (moving === "b" ? b : a).position, rotation };
  const base: IAutoMovieQuaternion = moving === "b" || rotation === null
    ? a.rotation
    : rotation;
  const relative: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(a.rotation),
    AutoMovieGeometryVector3.subtract(b.position, a.position),
  );
  const current: Float64Array | null = surfaces === null ? null : relativeValues(a, b, surfaces, false);
  const place = (axis: 0 | 1 | 2, part: "x" | "y" | "z"): number => {
    const range: IAskedRange | null = asked[axis]!;
    if (range === null) return relative[part];
    if (current === null) return bounded(range, relative[part]);
    const value: number = current[axis]! - origin(axis)!;
    return axis === 1 && surfaces !== null
      ? bounded(range, value)
      : relative[part] + bounded(range, value) - value;
  };
  const offset: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(base, {
    x: place(0, "x"),
    y: place(1, "y"),
    z: place(2, "z"),
  });
  return {
    position: moving === "b"
      ? AutoMovieGeometryVector3.add(a.position, offset)
      : AutoMovieGeometryVector3.subtract(b.position, offset),
    rotation,
  };
}

/** Relative place (and optionally turn) values between two frames without computing derivative columns. */
function relativeValues(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
  surfaces: ISurfacesAsk | null,
  withTurns: boolean = true,
): Float64Array {
  const { x, y, z, w } = a.rotation;
  const back: Float64Array = Float64Array.of(-x, -y, -z, w);
  const value: Float64Array = new Float64Array(6);
  AutoMovieGeometryRotationVectorOperations.turnVector(
    back,
    0,
    b.position.x - a.position.x,
    b.position.y - a.position.y,
    b.position.z - a.position.z,
    value,
    0,
  );
  if (withTurns) {
    const other: IAutoMovieQuaternion = surfaces === null
      ? b.rotation
      : AutoMovieGeometryQuaternion.multiply(b.rotation, FACES);
    const turn: Float64Array = new Float64Array(4);
    AutoMovieGeometryRotationVectorOperations.multiplyTurns(back, 0, [other.x, other.y, other.z, other.w], 0, turn, 0);
    const vector: Float64Array = chooseTurn(turn, null);
    value[3] = vector[0]! * DEGREE;
    value[4] = vector[1]! * DEGREE;
    value[5] = vector[2]! * DEGREE;
  }
  if (surfaces?.height !== null && surfaces?.height !== undefined) {
    const plane: IAutoMovieRigidTransform = surfaces.height.plane === "a" ? a : b;
    const frame: IAutoMovieRigidTransform = surfaces.height.plane === "a" ? b : a;
    const at: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(plane)(frame);
    value[1] = meetRound(null, surfaces.height.over, at).distance;
  }
  return value;
}

/** A place and, where it is asked whole, an attitude in the world. */
interface IHoldTarget {
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion | null;
}
