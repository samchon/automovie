import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { CONTROL_RISE } from "./CONTROL_RISE";
import { CONTROL_SELECTOR } from "./CONTROL_SELECTOR";

type Dimension = AutoMovieArchetypeControl.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * A control turning about an axis straight out of its panel: a hub whose arm
 * leans off the panel to a ball, or a selector head.
 */
export function declareControl(
  kind: AutoMovieArchetypeControl.Kind,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeControl.Affordance, Dimension> {
  const height: Quantity = { dimension: "height" };
  const out = { x: 0, y: 0, z: 1 } as const;
  const black: string = "#1d1d1d";
  const steel: string = "#2b2b2e";
  const axis = (
    z: Quantity,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part: null,
    offset: { y: height, z },
  });
  if (kind === "dial")
    return {
      type: "model",
      location,
      id: id ?? "dial",
      name: "selector dial",
      draw,
      parts: [
        {
          id: "head",
          color: black,
          shape: {
            type: "strut",
            radius: CONTROL_SELECTOR.head / 2,
            from: axis(0),
            to: axis(CONTROL_SELECTOR.proud),
          },
        },
      ],
      joints: [
        {
          id: "dial",
          kind: "knob",
          grip: "precision",
          at: { ...axis(CONTROL_SELECTOR.proud), facing: { out } },
          travel: CONTROL_SELECTOR.turn,
          reverse: CONTROL_SELECTOR.turn,
          carries: ["head"],
        },
      ],
      physics: {
        mass: CONTROL_SELECTOR.mass,
        material: "composite",
        acoustic: "metal",
      },
    };
  const half = (
    dimension: "hub" | "arm" | "knob" | "bore",
  ): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
    operator: "*",
    left: { dimension },
    right: 0.5,
  });
  return {
    type: "model",
    location,
    id: id ?? "lever",
    name: "ball lever",
    draw,
    parts: [
      {
        id: "hub",
        color: steel,
        shape: {
          type: "strut",
          radius: half("hub"),
          from: axis(0),
          to: axis({ dimension: "bore" }),
        },
      },
      {
        id: "arm",
        color: steel,
        shape: {
          type: "strut",
          radius: half("arm"),
          from: axis(half("bore")),
          to: {
            ...axis(half("bore")),
            turn: { x: CONTROL_RISE },
            reach: { y: { dimension: "length" } },
          },
        },
      },
      {
        id: "ball",
        color: black,
        shape: { type: "sphere", radius: half("knob") },
      },
    ],
    connections: [
      {
        parent: { part: "arm", align: { y: "max" } },
        child: { part: "ball" },
      },
    ],
    joints: [
      {
        id: "shaft",
        kind: "knob",
        at: { ...axis(0), facing: { out } },
        carries: ["hub", "arm", "ball"],
      },
    ],
    sites: [
      {
        id: "knob",
        kind: "handle",
        symmetry: "round",
        grip: "power",
        at: { part: "ball", axes: "model", facing: { out } },
        aperture: { dimension: "knob" },
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
