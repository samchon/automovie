import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { SCENIC_BASKET_BUILDS } from "./SCENIC_BASKET_BUILDS";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

type Affordance = AutoMovieArchetypeScenicBasket.Affordance;
type Dimension = AutoMovieArchetypeScenicBasket.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type RoundSection = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelRoundSection,
  Dimension
>;
type Body = Pick<
  IAutoMovieModelDeclaration<Affordance, Dimension>,
  "parts" | "connections" | "joints" | "relations" | "sites"
>;

/** Sides of the coil basket, enough to look round. */
const SIDES: number = 24;

/** The flaring wall's eight willow panels. */
const PANELS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];

/** A coil basket under a lid that lifts off, or an open fish basket flaring to its rim. */
export function createScenicBasketArchetype(
  params: AutoMovieArchetypeScenicBasket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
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
      ? declareCoilBasket(width, depth, height, {
          ...SCENIC_BASKET_BUILDS.coilBasket,
          ...params.build,
        })
      : declareFishBasket(width, depth, height, {
          ...SCENIC_BASKET_BUILDS.woodenFishBasket,
          ...params.build,
        })),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}

function declareCoilBasket(
  width: Value,
  depth: Value,
  height: Value,
  build: AutoMovieArchetypeScenicBasket.ICoilBuild,
): Body {
  const inner = 1 - build.wall;
  // The lip hangs in the mouth with a little slack, straight under the lid.
  const lip = inner * (1 - build.slack);
  const ring = (y: Value, share: number): RoundSection => ({
    y,
    radius: { x: scaled(share * 0.5, width), z: scaled(share * 0.5, depth) },
    segments: SIDES,
  });
  const lipRings = (share: number): RoundSection[] =>
    [0, scaled(build.lip, height)].map((y) => ring(y, share));
  const stack = declareScenicStack(width, depth, height, SIDES, [
    {
      id: "foot",
      color: build.footColor,
      height: build.foot,
      lower: build.footWidth,
      upper: 1,
      inner,
      plate: { at: "foot", share: build.floor },
    },
    {
      id: "body",
      color: build.bodyColor,
      height: 1 - build.foot - build.lid,
      lower: 1,
      upper: 1,
      inner,
      coils: { count: build.coils, groove: build.groove },
    },
    {
      id: "lid",
      color: build.lidColor,
      height: build.lid,
      lower: 1,
      upper: build.lidWidth,
      inner: lip * inner,
      plate: { at: "head", share: build.roof },
    },
  ]);
  return {
    parts: [
      ...stack.parts,
      {
        id: "lid-lip",
        shape: {
          type: "loft",
          outer: lipRings(lip),
          inner: lipRings(lip * inner),
          closed: true,
        },
        color: build.footColor,
      },
    ],
    connections: [
      ...stack.connections,
      {
        parent: { part: "lid-wall", align: { y: "min" } },
        child: { part: "lid-lip", align: { y: "max" } },
      },
    ],
    relations: [
      { type: "apart", things: ["lid-wall", "lid-lip"], from: ["body"] },
    ],
    joints: [
      {
        id: "lift",
        kind: "slider",
        at: {
          part: "lid",
          align: { y: "min" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["lid", "lid-wall", "lid-lip"],
        rides: null,
        travel: scaled(build.lift, height),
      },
    ],
    sites: touching([
      declareScenicSupport("top", "lid"),
      declareScenicSupport("inside", "foot", ["foot-wall"]),
      {
        id: "lid",
        kind: "handle",
        symmetry: "none",
        at: { part: "lid-wall", align: { y: "center" } },
        grip: "two-hand",
        length: width,
      },
    ]),
  };
}

function declareFishBasket(
  width: Value,
  depth: Value,
  height: Value,
  build: AutoMovieArchetypeScenicBasket.IFishBuild,
): Body {
  const foot = build.floorWidth;
  const hollow = 1 - build.wall;
  const floor: Value = scaled(build.floor, height);
  const flare: Value = difference(height, floor);
  const section = (share: number, y: Value): RoundSection => ({
    y,
    radius: {
      x: scaled(share * 0.5, width),
      z: scaled(share * 0.5, depth),
    },
    segments: PANELS.length,
  });
  return {
    parts: [
      {
        id: "floor",
        shape: {
          type: "loft",
          outer: [section(foot, 0), section(foot, floor)],
        },
        color: build.floorColor,
      },
      ...PANELS.map(
        (
          panel,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => {
          const side = (share: number, y: Value): RoundSection => ({
            ...section(share, y),
            segments: 1,
            arc: { from: panel * 45, to: (panel + 1) * 45 },
          });
          return {
            id: `willow-panel-${panel}`,
            shape: {
              type: "loft",
              outer: [side(foot, 0), side(1, flare)],
              inner: [side(foot * hollow, 0), side(hollow, flare)],
            },
            color: build.panelColors[panel % build.panelColors.length]!,
          };
        },
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...PANELS.map(
        (
          panel,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: { part: "floor", align: { y: "max" } },
          child: { part: `willow-panel-${panel}` },
        }),
      ),
    ],
    sites: touching([
      declareScenicSupport(
        "inside",
        "floor",
        PANELS.map((panel) => `willow-panel-${panel}`),
      ),
    ]),
  };
}
