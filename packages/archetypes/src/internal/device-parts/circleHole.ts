import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { circleOutline } from "./circleOutline";

/**
 * A round hole that leaves a whole circle free, as one ring of an extrusion.
 *
 * @param radius The radius of the circle that its sides pass.
 * @param centre Its middle.
 * @returns The ring's one arc entry.
 */
export function circleHole<D extends string>(
  radius: Bind<D>,
  centre: Readonly<{ x: Bind<D>; y: Bind<D> }>,
): readonly IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>[] {
  return circleOutline<D>(scaled<D>(CORNER, radius), centre);
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** The sixteen sides of a round hole pass its circle when its corners stand off this share. */
const CORNER: number = 1.02;
