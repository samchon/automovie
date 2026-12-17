import type { IAutoMovieModelOvalSection } from "@automovie/interface";

import { ellipsePerimeterRamanujan1 } from "../../ellipse-atlas/ellipsePerimeterRamanujan1";

/** The semi-axes of an oval section, metres. */
export interface IModelOvalSize {
  /** Along its X. */
  readonly across: number;

  /** Along its Z. */
  readonly along: number;
}

/**
 * Compute an oval section's semi-axes from whichever pair it states.
 *
 * An ellipse's perimeter grows with its size, so the one of the stated ratio is
 * scaled until it measures the stated length: {@link ellipsePerimeterRamanujan1}.
 *
 * @throws {Error} If it states neither pair alone or a size is not positive.
 */
export function sizeModelOval({
  across,
  along,
  perimeter,
  ratio,
}: IAutoMovieModelOvalSection): IModelOvalSize {
  const axes: boolean = across !== undefined && along !== undefined;
  const girth: boolean = perimeter !== undefined && ratio !== undefined;
  const stated: number[] = [across, along, perimeter, ratio].filter(
    (value): value is number => value !== undefined,
  );
  if (axes === girth || stated.length !== 2)
    throw new Error(
      "an oval states either its across and along or its perimeter and ratio",
    );
  for (const value of stated)
    if (!(value > 0 && value < Infinity))
      throw new Error(`its oval's ${value} is no positive size`);
  if (axes) return { across: across!, along: along! };
  const scale: number = perimeter! / ellipsePerimeterRamanujan1(ratio!, 1);
  return { across: ratio! * scale, along: scale };
}
