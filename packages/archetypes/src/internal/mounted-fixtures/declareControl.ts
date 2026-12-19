import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { CONTROL_RISE } from "./CONTROL_RISE";
import { CONTROL_SELECTOR } from "./CONTROL_SELECTOR";
import type { IControlChoices } from "./IControlChoices";

/**
 * A control turning about an axis straight out of its panel: a hub whose arm
 * leans off the panel to a ball, or a selector head.
 */
export function declareControl(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeControl.Dimension,
    IControlChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeControl.Affordance,
  AutoMovieArchetypeControl.Dimension
> {
  const { height, length, knob, arm, hub, bore, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeControl.Dimension, number>
    >;
  const out = { x: 0, y: 0, z: 1 } as const;
  const black: string = "#1d1d1d";
  const steel: string = "#2b2b2e";
  const axis = (z: number): IAutoMovieModelAnchor => ({
    part: null,
    offset: { y: height, z },
  });
  if (dimensions.choices.kind === "dial")
    return {
      id,
      name: "selector dial",
      dimensions,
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
  const half = (of: "hub" | "arm" | "knob" | "bore"): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.5, powers: { [of]: 1 } }] },
      { hub, arm, knob, bore },
    );
  return {
    id,
    name: "ball lever",
    dimensions,
    parts: [
      {
        id: "hub",
        color: steel,
        shape: {
          type: "strut",
          radius: half("hub"),
          from: axis(0),
          to: axis(bore),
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
            reach: { y: length },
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
        aperture: knob,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
