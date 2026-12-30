import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRoundSection,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { IScenicLayer } from "./IScenicLayer";
import { SCENIC_BASKET_BUILDS } from "./SCENIC_BASKET_BUILDS";
import { SCENIC_BASKET_COLORS } from "./SCENIC_BASKET_COLORS";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicStack } from "./declareScenicStack";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

/** A coil basket under a lid that lifts off, or an open fish basket flaring to its rim. */
export function createScenicBasketArchetype(
  params: AutoMovieArchetypeScenicBasket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const draw = drawScenicContainer(params.kind, {
    width: params.width, depth: params.depth, height: params.height, mass: params.mass,
  }, seed);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES[params.kind],
    draw,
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
type Affordance = AutoMovieArchetypeScenicBasket.Affordance;
type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Dimension = AutoMovieArchetypeScenicBasket.Dimension;
type Share = IAutoMovieModelDeclaration.IBind<number, never>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type RoundSection = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelRoundSection,
  Dimension
>;

type Body = Pick<
  IAutoMovieModelDeclaration<Affordance, Dimension>,
  "groups" | "parts" | "connections" | "joints" | "relations" | "sites" | "stands" | "rig"
>;

/** Sides of the coil basket, enough to look round. */
const SIDES: number = 24;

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
  const inner = difference<never>(1, build.wall);
  // The lip hangs in the mouth with a little slack, straight under the lid.
  const lip = scaled<never>(inner, difference<never>(1, build.slack));
  const ring = (y: Value, share: Share): RoundSection => ({
    y,
    radius: { x: scaled(scaled<never>(share, 0.5), width), z: scaled(scaled<never>(share, 0.5), depth) },
    segments: SIDES,
  });
  const lipRings = (share: Share): RoundSection[] =>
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
      height: difference<never>(difference<never>(1, build.foot), build.lid),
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
      inner: scaled<never>(lip, inner),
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
    groups: stack.groups,
    parts: [
      ...stack.parts,
      ...(lidded
        ? [
            {
              id: "lid-lip",
              shape: {
                type: "loft" as const,
                outer: lipRings(lip),
                inner: lipRings(scaled<never>(lip, inner)),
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
  const foot = build.floorWidth;
  const hollow = difference<never>(1, build.wall);
  const floor: Value = scaled(build.floor, height);
  const flare: Value = difference(height, floor);
  const section = (share: Share, y: Value, segments: number): RoundSection => ({
    y,
    radius: {
      x: scaled(scaled<never>(share, 0.5), width),
      z: scaled(scaled<never>(share, 0.5), depth),
    },
    segments,
  });
  const base = (segments: number): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: "floor",
    shape: {
      type: "loft",
      outer: [section(foot, 0, segments), section(foot, floor, segments)],
    },
    color: colors.floor,
  });
  const angle = (dimension: IAutoMovieCountedGroup.Index) =>
    quotient<Scoped>(scaled<Scoped>(360, { dimension }), build.panels);
  const side = (share: Share, y: Value) => ({
    ...section(share, y, 1),
    arc: { from: angle("{panel}"), to: angle("{panel.next}") },
  });
  const id = "willow-panel-{panel}";
  return {
    parts: [],
    connections: [{ parent: { part: null }, child: { part: "floor", align: { y: "min" } } }],
    groups: [{
      index: "panel",
      count: {
        name: "panels", value: build.panels, least: 3, most: MOST_COPIES,
        reason: "The basket wall needs whole courses or panels.",
      },
      atFirst: { parts: [base(build.panels)] },
      empty: { parts: [base(SIDES)] },
      cycle: colors.panels.map((color): IAutoMovieModelDeclaration.IGroupBody<Dimension> => ({
        parts: [{
          id,
          shape: {
            type: "loft",
            outer: [side(foot, 0), side(1, flare)],
            inner: [side(scaled<never>(foot, hollow), 0), side(hollow, flare)],
          },
          color,
        }],
        connections: [{ parent: { part: "floor", align: { y: "max" } }, child: { part: id } }],
        walls: { inside: [id] },
      })),
    }],
    sites: touching([declareScenicSupport("inside", "floor")]),
  };
}
