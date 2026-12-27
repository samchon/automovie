import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IAskedPlace } from "./IAskedPlace";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IProvenMiss } from "./IProvenMiss";
import { pivotFrame } from "./pivotFrame";
import { proveSpan } from "./proveSpan";

const AXES: readonly ["x", "y", "z"] = ["x", "y", "z"];
const TURNS: readonly string[] = ["turnX", "turnY", "turnZ"];

/**
 * Prove that a frame cannot come to its wanted place.
 *
 * With its attitude the last joint before the frame has a wanted place too, and one joint less leads
 * there. So a foot that has to stand flat is out of reach before its leg is as long as the way to its
 * sole. The greater lack of both counts.
 *
 * @param own The rows of the wish.
 * @returns `null` where nothing is proven.
 */
export function provePlace(
  problem: IPoseProblem,
  scene: IMeasuringScene,
  { a, b, parts, extent, turned }: IAskedPlace,
  own: readonly IPoseRow[],
): IAutoMovieStagingResult<Omit<IProvenMiss, "statement"> | null> {
  const rowOf = (name: string): IPoseRow | undefined => own.find(
    ({ part }) => part === name,
  );
  const places: readonly IPoseRow[] = parts.flatMap(
    (name) => rowOf(name) ?? [],
  );
  const lacking: IPoseRow | undefined = places.find(
    ({ lower, upper }) => lower > 1 || upper < -1,
  );
  if (lacking === undefined) return { success: true, value: null };
  const [from, to] = [
    placeFrame(scene.placing, a),
    placeFrame(scene.placing, b),
  ];
  if (!from.success) return from;
  if (!to.success) return to;

  const { inverse, multiply, rotateVector, fromAxisAngleVector, DEG2RAD } = AutoMovieGeometryQuaternion;
  const { subtract, component, length } = AutoMovieGeometryVector3;
  const local: IAutoMovieVector3 =
    rotateVector(
      inverse(from.value.at.rotation),
      subtract(to.value.at.position, from.value.at.position),
    );
  const bounds: readonly (readonly [low: number, high: number])[] = AXES.map(
    (name, axis) => {
      const row: IPoseRow | undefined = places.find(({ part }) => part === name);
      if (row === undefined) return [-Infinity, Infinity];
      const more: number = name === "y" ? (extent ?? 0) : 0;
      const value: number = name === "y" && extent !== null
        ? row.value
        : component(local, axis);
      return [
        value + row.lower * row.tolerance - more,
        value + row.upper * row.tolerance + more,
      ];
    },
  );
  const proof = proveSpan(problem, scene, a, b, bounds, lacking.tolerance);
  if (!proof.success) return proof;
  const tell = (
    value: typeof proof.value,
  ): IAutoMovieStagingResult<Omit<IProvenMiss, "statement"> | null> =>
    ({ success: true, value: value && { rows: places, ...value } });

  const turns: readonly IPoseRow[] = TURNS.flatMap((name) => rowOf(name) ?? []);
  if (
    turned === null ||
    turns.length < TURNS.length ||
    turns.some((
    { lower, upper },
  ) => lower !== upper)
  )
    return tell(proof.value);
  const pivot: IAutoMovieResolvedFrame | null = pivotFrame(problem, scene, b);
  if (pivot === null) return tell(proof.value);
  const hung = placeFrame(scene.placing, pivot);
  if (!hung.success) return hung;
  const [x, y, z] = turns.map(
    ({ value, lower, tolerance }) => (value + lower * tolerance) * DEG2RAD,
  );
  const attitude: IAutoMovieQuaternion = multiply(
    fromAxisAngleVector({ x: x!, y: y!, z: z! }),
    turned,
  );
  const arm: IAutoMovieVector3 =
    rotateVector(
      inverse(to.value.at.rotation),
      subtract(hung.value.at.position, to.value.at.position),
    );
  const shift: IAutoMovieVector3 = rotateVector(attitude, arm);
  // Each part of the turn may miss by its tolerance, which moves the joint too.
  const strays: number = length(arm) *
    Math.sqrt(3) *
    turns[0]!.tolerance *
    DEG2RAD;
  const held = proveSpan(
    problem,
    scene,
    a,
    pivot,
    bounds.map(
      ([low, high], axis) => [low + component(shift, axis), high + component(shift, axis)] as const,
    ),
    lacking.tolerance + strays,
  );
  if (!held.success) return held;
  return tell(
    (held.value?.remains.value ?? 0) > (proof.value?.remains.value ?? 0)
      ? held.value
      : proof.value,
  );
}
