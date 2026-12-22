import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { chamferedXY, mul } from "../hobby-geometry/hobbyGeometry";
import { TABLETOP_SOCIAL_PROPS_BANDS } from "./TABLETOP_SOCIAL_PROPS_BANDS";
import { TABLETOP_SOCIAL_PROPS_OPTIONS } from "./TABLETOP_SOCIAL_PROPS_OPTIONS";
import { TABLETOP_SOCIAL_PROPS_UNITS } from "./TABLETOP_SOCIAL_PROPS_UNITS";

type Affordance = AutoMovieArchetypeTabletopSocialProps.Affordance;
type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Element> = IAutoMovieModelDeclaration.INode<Element, Dimension>;

/**
 * A two-faced chess clock: a wooden case with a dial and a hand for each
 * player on its `+Z` face and a button above each dial.
 */
export function createChessClock(
  params: AutoMovieArchetypeTabletopSocialProps.IChessClockParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const dial = { dimension: "dialDiameter" } as const;
  const button = { dimension: "buttonDiameter" } as const;
  const rise = { dimension: "buttonRise" } as const;
  const travel = { dimension: "buttonTravel" } as const;
  const mass = { dimension: "mass" } as const;
  const dialRadius = mul(0.5, dial);
  const dialDeep = mul(0.02, dial);
  const quarter = mul(0.25, width);
  const halfDepth = mul(0.5, depth);

  const face = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "ellipsoid",
      radii: { x: dialRadius, y: dialRadius, z: dialDeep },
      latitudes: 8,
      longitudes: 24,
    },
    color: "#f4f1e8",
  });
  const hand = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: {
      type: "extrusion",
      outer: [
        { x: mul(-0.03, dial), y: 0 },
        { x: mul(0.03, dial), y: 0 },
        { x: mul(0.01, dial), y: mul(0.4, dial) },
        { x: mul(-0.01, dial), y: mul(0.4, dial) },
      ],
      depth: dialDeep,
    },
    color: "#1d1f22",
  });
  const knob = (name: string): Node<IAutoMovieModelElement> => ({
    id: name,
    shape: { type: "cylinder", radius: mul(0.5, button), height: rise },
    color: "#b08a3c",
  });
  const mountDial = (
    name: string,
    x: Value,
  ): Node<IAutoMovieModelConnection> => ({
    parent: {
      part: "body",
      align: { y: "center", z: "max" },
      offset: { x },
    },
    child: { part: name, align: { z: "min" } },
  });
  const mountHand = (
    name: string,
    on: string,
  ): Node<IAutoMovieModelConnection> => ({
    parent: { part: on, align: { z: "max" } },
    child: { part: name, align: { y: "min", z: "min" } },
  });
  const top = (x: Value) =>
    ({
      part: "body",
      align: { y: "max", z: "center" },
      offset: { x },
    }) as const;
  const mountButton = (
    name: string,
    x: Value,
  ): Node<IAutoMovieModelConnection> => ({
    parent: top(x),
    child: { part: name, align: { y: "min" } },
  });
  const press = (
    name: "leftButton" | "rightButton",
    part: string,
    x: Value,
  ): Node<IAutoMovieModelJoint<Affordance>> => ({
    id: name,
    kind: "button",
    at: top(x),
    travel,
    carries: [part],
  });

  return {
    type: "model",
    location,
    id: id ?? "chessClock",
    name: "chess clock",
    draw: {
      family: "tabletopSocialProps",
      units: TABLETOP_SOCIAL_PROPS_UNITS,
      seed,
      fixed,
      bands: TABLETOP_SOCIAL_PROPS_BANDS.chessClock,
      choices: {
        kind: { value: "chessClock", options: TABLETOP_SOCIAL_PROPS_OPTIONS },
      },
      constraints: [
        {
          terms: { height: 1, dialDiameter: -1 },
          minimum: 0,
          reason: "The dials fit on the front.",
        },
        {
          terms: { width: 0.5, dialDiameter: -1 },
          minimum: 0,
          reason: "The two dials stand apart.",
        },
        {
          terms: { width: 0.5, buttonDiameter: -1 },
          minimum: 0,
          reason: "The two buttons stand apart.",
        },
        {
          terms: { depth: 1, buttonDiameter: -1 },
          minimum: 0,
          reason: "The buttons fit on the top.",
        },
        {
          terms: { buttonRise: 1, buttonTravel: -1 },
          minimum: 0,
          reason: "A pressed button does not sink below the case top.",
        },
        {
          terms: { width: 1, height: -0.48 },
          minimum: 0,
          reason: "The case is wide enough for its cut corners.",
        },
      ],
    },
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [
            chamferedXY(0, width, 0, height, mul(-1, halfDepth)),
            chamferedXY(0, width, 0, height, halfDepth),
          ],
        },
        color: "#6b4423",
      },
      face("dialLeft"),
      face("dialRight"),
      hand("handLeft"),
      hand("handRight"),
      knob("buttonLeft"),
      knob("buttonRight"),
    ],
    connections: [
      mountDial("dialLeft", quarter),
      mountDial("dialRight", mul(-1, quarter)),
      mountHand("handLeft", "dialLeft"),
      mountHand("handRight", "dialRight"),
      mountButton("buttonLeft", quarter),
      mountButton("buttonRight", mul(-1, quarter)),
    ],
    joints: [
      press("leftButton", "buttonLeft", quarter),
      press("rightButton", "buttonRight", mul(-1, quarter)),
    ],
    stands: true,
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
