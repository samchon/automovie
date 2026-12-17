import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeScenicBasket } from "../../props/container/AutoMovieArchetypeScenicBasket";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";
import { scenicOctagon } from "./scenicOctagon";

type Body = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicBasket.Affordance,
    AutoMovieArchetypeScenicBasket.Dimension
  >,
  "parts" | "connections" | "sites"
>;

/** The coil basket's lid top as a share of its width. */
const LID: number = 0.88;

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
      { id: "lid", color: "#b58a50", height: 0.14, lower: 1, upper: LID },
    ]),
    sites: [
      declareScenicSupport(
        "top",
        "lid",
        width * LID * Math.SQRT1_2,
        depth * LID * Math.SQRT1_2,
      ),
    ],
  };
}

function declareFishBasket(width: number, depth: number, height: number): Body {
  const floor: number = height * FLOOR_HEIGHT;
  const low = scenicOctagon(width * FLOOR, depth * FLOOR, 0);
  const lowInner = scenicOctagon(
    width * FLOOR * HOLLOW,
    depth * FLOOR * HOLLOW,
    0,
  );
  const rim = scenicOctagon(width, depth, height - floor);
  const rimInner = scenicOctagon(
    width * HOLLOW,
    depth * HOLLOW,
    height - floor,
  );
  return {
    parts: [
      {
        id: "floor",
        shape: {
          type: "loft",
          outer: [low, scenicOctagon(width * FLOOR, depth * FLOOR, floor)],
        },
        color: "#806342",
      },
      ...PANELS.map((panel): IAutoMovieModelElement => {
        const next: number = (panel + 1) % PANELS.length;
        return {
          id: `willow-panel-${panel}`,
          shape: {
            type: "loft",
            outer: [
              [low[panel]!, low[next]!],
              [rim[panel]!, rim[next]!],
            ],
            inner: [
              [lowInner[panel]!, lowInner[next]!],
              [rimInner[panel]!, rimInner[next]!],
            ],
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
        width * FLOOR * HOLLOW * Math.SQRT1_2,
        depth * FLOOR * HOLLOW * Math.SQRT1_2,
      ),
    ],
  };
}
