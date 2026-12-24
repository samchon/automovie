import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitRoot } from "./IGaitRoot";
import type { IGaitStance } from "./IGaitStance";
import { placeLevel } from "./placeLevel";
import { soleHeading } from "./soleHeading";

/**
 * Carry a stance's root along with its soles.
 *
 * The root keeps the place it has over the same soles in the reference, so it
 * turns by the mean of their turns and moves as far as their middle.
 *
 * @param props.reference The stance to keep: the entered one, or the body's rest
 *   where the action ends at rest.
 * @param props.feet The soles that bear.
 * @param props.heading The root's heading, where it is declared.
 * @returns The root, or `null` when no placed sole bears.
 */
export function settleRoot(props: {
  reference: IGaitStance;
  feet: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieRigidTransform | null>>>;
  heading?: number;
}): IGaitRoot | null {
  const { reference, feet } = props;
  const before: IAutoMovieRigidTransform[] = [];
  const after: IAutoMovieRigidTransform[] = [];
  for (const side of ["left", "right"] as const) {
    const place: IAutoMovieRigidTransform | null | undefined = feet[side];
    if (!place) continue;
    before.push(reference.feet[side]);
    after.push(place);
  }
  if (!after.length) return null;
  const turns: number[] = after.map((
    place: IAutoMovieRigidTransform,
    k: number,
  ): number =>
    soleHeading(place) - soleHeading(before[k]!));
  // Halfway along the shorter arc between both turns, which may pass 180 degrees.
  const turned: number = turns[0]! +
    Math3.shortestDegrees(turns.at(-1)! - turns[0]!) / 2;
  const { root } = reference;
  const heading: number = props.heading ??
    root.heading + Math3.shortestDegrees(turned);
  const offset: IAutoMovieVector3 = placeLevel(
    { x: 0, y: 0, z: 0 },
    -root.heading,
    V.subtract(root.position, middle(before)),
  ).position;
  return {
    position: placeLevel(middle(after), heading, offset).position,
    heading,
  };
}

function middle(
  places: readonly IAutoMovieRigidTransform[],
): IAutoMovieVector3 {
  return V.mean(
    places.map(
      (place: IAutoMovieRigidTransform): IAutoMovieVector3 => place.position,
    ),
  );
}
