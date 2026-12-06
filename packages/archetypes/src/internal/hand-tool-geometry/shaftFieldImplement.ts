import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";

/**
 * Registers the two-hand bar a field implement is held by, along `+Y`.
 *
 * @param builder The long tool's builder.
 * @param from The bar's lower end, metres up the implement.
 * @param to The bar's upper end, metres up the implement.
 * @param wrap The held radius, metres.
 */
export function shaftFieldImplement(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  >,
  from: number,
  to: number,
  wrap: number,
): void {
  builder.affordance({
    id: "shaft",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, (from + to) / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "two-hand",
    aperture: 2 * wrap,
    length: to - from,
  });
}
