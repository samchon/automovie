import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

type Value = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeScenicBasket.Dimension>;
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
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScenicBasket.Affordance,
  AutoMovieArchetypeScenicBasket.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES[params.kind],
    draw: drawScenicContainer(params.kind, params, seed),
    ...(params.kind === "coilBasket"
      ? declareCoilBasket(width, depth, height)
      : declareFishBasket(width, depth, height)),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}

function declareCoilBasket(width: Value, depth: Value, height: Value): Body {
  return {
    ...declareScenicStack(width, depth, height, [
      { id: "foot", color: "#a87947", height: 0.22, lower: 0.82, upper: 1 },
      { id: "body", color: "#c49a61", height: 0.64, lower: 1, upper: 1 },
      { id: "lid", color: "#b58a50", height: 0.14, lower: 1, upper: 0.88 },
    ]),
    sites: [declareScenicSupport("top", "lid")],
  };
}

function declareFishBasket(width: Value, depth: Value, height: Value): Body {
  const scaled = (size: Value, factor: number) => ({ operator: "*", left: factor, right: size } as const);
  const floor = scaled(height, FLOOR_HEIGHT);
  const flare = { operator: "-", left: height, right: floor } as const;
  const section = (share: number, y: Value): IAutoMovieModelDeclaration.IBind<IAutoMovieModelRoundSection, AutoMovieArchetypeScenicBasket.Dimension> => ({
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
      ...PANELS.map((panel): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeScenicBasket.Dimension> => {
        const side = (share: number, y: Value): IAutoMovieModelDeclaration.IBind<IAutoMovieModelRoundSection, AutoMovieArchetypeScenicBasket.Dimension> => ({
          ...section(share, y),
          segments: 1,
          arc: {
            from: panel * 45, to: (panel + 1) * 45,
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
        (panel): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeScenicBasket.Dimension> => ({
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
