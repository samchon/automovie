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
import type { IScenicLayer } from "./IScenicLayer";
import { SCENIC_BASKET_BUILDS } from "./SCENIC_BASKET_BUILDS";
import { SCENIC_BASKET_COLORS } from "./SCENIC_BASKET_COLORS";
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
  "parts" | "connections" | "joints" | "relations" | "sites" | "stands" | "rig"
>;

/** Sides of the coil basket, enough to look round. */
const SIDES: number = 24;

/** A coil basket under a lid that lifts off, or an open fish basket flaring to its rim. */
export function createScenicBasketArchetype(
  params: AutoMovieArchetypeScenicBasket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const { piece: _piece, ...drawParams } =
    params.kind === "coilBasket" ? params : { ...params, piece: undefined };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES[params.kind],
    draw: drawScenicContainer(params.kind, drawParams, seed),
    ...(params.kind === "coilBasket"
      ? declareCoilBasket(
          width,
          depth,
          height,
          { ...SCENIC_BASKET_BUILDS.coilBasket, ...params.build },
          { ...SCENIC_BASKET_COLORS.coilBasket, ...params.colors },
          params.piece ?? "whole",
        )
      : declareFishBasket(
          width,
          depth,
          height,
          { ...SCENIC_BASKET_BUILDS.woodenFishBasket, ...params.build },
          { ...SCENIC_BASKET_COLORS.woodenFishBasket, ...params.colors },
        )),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}

function declareCoilBasket(
  width: Value,
  depth: Value,
  height: Value,
  build: AutoMovieArchetypeScenicBasket.ICoilBuild,
  colors: AutoMovieArchetypeScenicBasket.IColors["coilBasket"],
  piece: AutoMovieArchetypeScenicBasket.Piece,
): Body {
  const lidded: boolean = piece !== "open";
  const hollow: boolean = piece !== "lid";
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
  const layers: readonly IScenicLayer[] = [
    {
      id: "foot",
      color: colors.foot,
      height: build.foot,
      lower: build.footWidth,
      upper: 1,
      inner,
      plate: { at: "foot", share: build.floor },
    },
    {
      id: "body",
      color: colors.body,
      height: 1 - build.foot - build.lid,
      lower: 1,
      upper: 1,
      inner,
      coils: { count: build.coils, groove: build.groove },
    },
    {
      id: "lid",
      color: colors.lid,
      height: build.lid,
      lower: 1,
      upper: build.lidWidth,
      inner: lip * inner,
      plate: { at: "head", share: build.roof },
    },
  ];
  const stack = declareScenicStack(
    width,
    depth,
    height,
    SIDES,
    layers.slice(hollow ? 0 : 2, lidded ? 3 : 2),
  );
  return {
    // A lid of its own is declared with its lip below height zero.
    stands: !hollow,
    parts: [
      ...stack.parts,
      ...(lidded
        ? [
            {
              id: "lid-lip",
              shape: {
                type: "loft" as const,
                outer: lipRings(lip),
                inner: lipRings(lip * inner),
                closed: true,
              },
              color: colors.foot,
            },
          ]
        : []),
    ],
    connections: [
      ...stack.connections,
      ...(lidded
        ? [
            {
              parent: { part: "lid-wall", align: { y: "min" as const } },
              child: { part: "lid-lip", align: { y: "max" as const } },
            },
          ]
        : []),
    ],
    relations: piece !== "whole" ? [] : [
      { type: "apart", things: ["lid-wall", "lid-lip"], from: ["body"] },
    ],
    joints: piece !== "whole" ? [] : [
      {
        id: "lid",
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
    ...(piece !== "whole"
      ? {}
      : {
          rig: {
            coordinates: [
              { coordinate: { of: "lid" }, stiffness: 0, damping: 0, friction: 0 },
            ],
            loose: [{ type: "joints" as const, id: "lidLoose", joints: ["lid"] }],
          },
        }),
    sites: touching([
      ...(hollow ? [declareScenicSupport("inside", "foot", ["foot-wall"])] : []),
      ...(lidded
        ? [
            declareScenicSupport("top", "lid"),
            {
              id: "lidGrip" as const,
              symmetry: "none" as const,
              at: { part: "lid-wall", align: { y: "center" as const } },
              length: width,
            },
          ]
        : []),
      ...(piece === "open"
        ? [{ id: "edge" as const, at: { part: "body", align: { y: "max" as const } } }]
        : []),
      ...(piece === "lid"
        ? [
            {
              id: "seat" as const,
              at: {
                part: "lid-wall",
                align: { y: "min" as const },
                facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
              },
            },
          ]
        : []),
    ]),
  };
}

function declareFishBasket(
  width: Value,
  depth: Value,
  height: Value,
  build: AutoMovieArchetypeScenicBasket.IFishBuild,
  colors: AutoMovieArchetypeScenicBasket.IColors["woodenFishBasket"],
): Body {
  const panels: readonly number[] = Array.from(
    { length: build.panels },
    (_, panel) => panel,
  );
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
    segments: build.panels,
  });
  return {
    parts: [
      {
        id: "floor",
        shape: {
          type: "loft",
          outer: [section(foot, 0), section(foot, floor)],
        },
        color: colors.floor,
      },
      ...panels.map(
        (
          panel,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => {
          const side = (share: number, y: Value): RoundSection => ({
            ...section(share, y),
            segments: 1,
            arc: {
              from: (360 * panel) / build.panels,
              to: (360 * (panel + 1)) / build.panels,
            },
          });
          return {
            id: `willow-panel-${panel}`,
            shape: {
              type: "loft",
              outer: [side(foot, 0), side(1, flare)],
              inner: [side(foot * hollow, 0), side(hollow, flare)],
            },
            color: colors.panels[panel % colors.panels.length]!,
          };
        },
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...panels.map(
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
        panels.map((panel) => `willow-panel-${panel}`),
      ),
    ]),
  };
}
