import { nclose } from "@automovie/config";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";
import { placePath } from "./placePath";
import { rotatePoint } from "./rotatePoint";

/**
 * Name each anchor that a mirrored request does not put on the other side of `x = 0`, by
 * its position, its front and its upward side. A turn cannot mirror the third axis.
 */
export function listMirrorMisses(before: IPlaceReading, after: IPlaceReading): string[] {
  const mirrored: ReadonlyMap<string, number[]> = new Map(
    framesOf(after).map(([name, frame]) => [name, numbersOf(frame)]),
  );
  return framesOf(before).flatMap(([name, frame]): string[] => {
    // Every third number is along X, the axis across the mirror.
    const expected: number[] = numbersOf(frame).map((value, i) => (i % 3 ? value : -value));
    const actual: number[] | undefined = mirrored.get(name);
    return actual?.every((value, i) => nclose(value, expected[i]!, 1e-9))
      ? []
      : [`mirrored place of ${name}: ${show(expected)} became ${show(actual)}`];
  });
}

function framesOf({
  compiler,
  environment,
}: IPlaceReading): (readonly [string, IAutoMovieRigidTransform])[] {
  if (environment === null) return [];
  return (compiler.environment.anchors(environment).value ?? []).map(
    ({ path, frame }) => [placePath(path), frame] as const,
  );
}

/** The position, the `+Z` and the `+Y` of a frame. */
function numbersOf({ position, rotation }: IAutoMovieRigidTransform): number[] {
  return [
    position,
    rotatePoint(rotation, { x: 0, y: 0, z: 1 }),
    rotatePoint(rotation, { x: 0, y: 1, z: 0 }),
  ].flatMap(({ x, y, z }: IAutoMovieVector3) => [x, y, z]);
}

function show(values: readonly number[] | undefined): string {
  return values?.map((value) => Number(value.toFixed(6))).join(", ") ?? "nothing";
}
