import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingLane } from "../../sport/court/AutoMovieArchetypeBowlingLane";
import { BOWLING_LANE_PINS } from "./BOWLING_LANE_PINS";

/**
 * A ten-pin lane with the foul line at Z = 0, the approach along -Z and the
 * first pin 60 ft along +Z.
 */
export function declareBowlingLane(
  dimensions: IAutoMovieModelDimensions<"width">,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBowlingLane.Affordance, "width"> {
  const { width } = dimensions.values as Readonly<Record<"width", number>>;
  const inch: number = AutoMovieArchetypeUnits.INCH;
  const spacing: number = 12 * inch;
  const head: number = 60 * spacing;
  const length: number = head + 34.1875 * inch;
  const approach: number = 15 * spacing;
  const gutter: number = 9.25 * inch;
  const sunk: number = -0.11;
  const height: number = 0.08;
  const gutters = [
    { name: "leftGutter", x: (width + gutter) / 2 },
    { name: "rightGutter", x: -(width + gutter) / 2 },
  ] as const;
  // Each pin's place across its row, in half spacings, and its row. Rows of an
  // equilateral triangle stand the square root of three quarters apart.
  const pins = [
    [0, 0],
    [1, 1],
    [-1, 1],
    [2, 2],
    [0, 2],
    [-2, 2],
    [3, 3],
    [1, 3],
    [-1, 3],
    [-3, 3],
  ].map(([across, row], index) => ({
    name: BOWLING_LANE_PINS[index]!,
    spot: {
      x: (across! * spacing) / 2,
      z: head + row! * spacing * 0.8660254037844386,
    },
  }));
  return {
    id,
    name: "ten-pin bowling lane",
    dimensions,
    parts: [
      {
        id: "approach",
        color: "#b68b52",
        shape: {
          type: "box",
          width: width + 2 * gutter,
          height,
          depth: approach - inch,
        },
      },
      {
        id: "foulLine",
        color: "#24201e",
        shape: { type: "box", width: width + 2 * gutter, height, depth: inch },
      },
      {
        id: "lane",
        color: "#d8ad67",
        shape: { type: "box", width, height, depth: length },
      },
      ...gutters.map(
        ({ name }): IAutoMovieModelElement => ({
          id: name,
          color: "#51555b",
          shape: { type: "box", width: gutter, height, depth: length },
        }),
      ),
      ...pins.map(
        ({ name, spot }): IAutoMovieModelElement => ({
          id: name,
          color: "#7a5d39",
          shape: {
            type: "strut",
            radius: 1.125 * inch,
            from: { part: null, offset: { ...spot, y: -0.001 } },
            to: { part: null, offset: spot },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "foulLine", align: { y: "max", z: "max" } },
      },
      {
        parent: { part: "foulLine", align: { z: "min" } },
        child: { part: "approach", align: { z: "max" } },
      },
      {
        parent: { part: null },
        child: { part: "lane", align: { y: "max", z: "min" } },
      },
      ...gutters.map(
        ({ name, x }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { x, y: sunk } },
          child: { part: name, align: { y: "max", z: "min" } },
        }),
      ),
    ],
    sites: [
      ...gutters.map(
        ({
          name,
        }): IAutoMovieModelSite<AutoMovieArchetypeBowlingLane.Affordance> => ({
          id: name,
          kind: "surface",
          at: { part: name, align: { y: "max" } },
          width: gutter,
          depth: length,
        }),
      ),
      {
        id: "approach",
        kind: "surface",
        at: { part: null, offset: { z: -approach / 2 } },
        width: width + 2 * gutter,
        depth: approach,
      },
      {
        id: "lane",
        kind: "surface",
        at: { part: "lane", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "foulLine",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      ...pins.map(
        ({
          name,
          spot,
        }): IAutoMovieModelSite<AutoMovieArchetypeBowlingLane.Affordance> => ({
          id: name,
          kind: "socket",
          at: { part: null, offset: spot },
        }),
      ),
    ],
    // A fixed lane uses a nominal assembly mass, independent of pin mass.
    physics: { mass: 1000, material: "wood" },
  };
}
