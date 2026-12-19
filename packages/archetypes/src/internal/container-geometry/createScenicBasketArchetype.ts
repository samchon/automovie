import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

type Body = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicBasket.Affordance,
    AutoMovieArchetypeScenicBasket.Dimension
  >,
  "parts" | "connections" | "sites"
>;

/** The fish basket's floor as a share of its rim, and its hollow of its outside. */
const FLOOR: number = 0.62;
const HOLLOW: number = 0.88;

/** The fish basket's floor height and the flaring wall's eight willow panels. */
const FLOOR_HEIGHT: number = 0.1;
const PANELS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];
const WILLOW: readonly string[] = ["#a68752", "#967744"];

/** A lidded coil basket, or an open fish basket flaring to its rim. */
export function createScenicBasketArchetype(
  params: AutoMovieArchetypeScenicBasket.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeScenicBasket.Affordance,
  AutoMovieArchetypeScenicBasket.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawScenicContainer(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, depth, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeScenicBasket.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: SCENIC_CONTAINER_NAMES[params.kind],
    dimensions: dimensions.value,
    ...(params.kind === "coilBasket"
      ? declareCoilBasket(width, depth, height)
      : declareFishBasket(width, depth, height)),
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}

function declareCoilBasket(width: number, depth: number, height: number): Body {
  return {
    ...declareScenicStack(width, depth, height, [
      { id: "foot", color: "#a87947", height: 0.22, lower: 0.82, upper: 1 },
      { id: "body", color: "#c49a61", height: 0.64, lower: 1, upper: 1 },
      { id: "lid", color: "#b58a50", height: 0.14, lower: 1, upper: 0.88 },
    ]),
    sites: [declareScenicSupport("top", "lid")],
  };
}

function declareFishBasket(width: number, depth: number, height: number): Body {
  const scaled = (size: number, factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { size: 1 } }] },
      { size },
    );
  const floor: number = scaled(height, FLOOR_HEIGHT);
  const flare: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -1, powers: { floor: 1 } },
      ],
    },
    { height, floor },
  );
  const section = (share: number, y: number): IAutoMovieModelRoundSection => ({
    y,
    radius: {
      x: scaled(width, share * 0.5),
      z: scaled(depth, share * 0.5),
    },
    segments: PANELS.length,
  });
  return {
    parts: [
      {
        id: "floor",
        shape: {
          type: "loft",
          outer: [section(FLOOR, 0), section(FLOOR, floor)],
        },
        color: "#806342",
      },
      ...PANELS.map((panel): IAutoMovieModelElement => {
        const side = (share: number, y: number): IAutoMovieModelRoundSection => ({
          ...section(share, y),
          segments: 1,
          arc: {
            from: scaled(panel, 45),
            to: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: 45, powers: { panel: 1 } }, { factor: 45 }] },
              { panel },
            ),
          },
        });
        return {
          id: `willow-panel-${panel}`,
          shape: {
            type: "loft",
            outer: [side(FLOOR, 0), side(1, flare)],
            inner: [side(FLOOR * HOLLOW, 0), side(HOLLOW, flare)],
          },
          color: WILLOW[panel % 2]!,
        };
      }),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...PANELS.map(
        (panel): IAutoMovieModelConnection => ({
          parent: { part: "floor", align: { y: "max" } },
          child: { part: `willow-panel-${panel}` },
        }),
      ),
    ],
    sites: [
      declareScenicSupport(
        "inside",
        "floor",
        PANELS.map((panel) => `willow-panel-${panel}`),
      ),
    ],
  };
}
