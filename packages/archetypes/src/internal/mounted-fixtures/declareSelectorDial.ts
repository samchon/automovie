import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeControl.Dimension;

/**
 * Authored form of a selector head: its bezel's share of how far the head
 * stands proud, and the bar's length and width as shares of the head's
 * diameter. The bar's corners stay within the bezel.
 */
const FORM = { bezel: 0.4, length: 0.94, width: 0.26 } as const;

/** A round bezel with a bar across it, upright at rest, that turns as one. */
export function declareSelectorDial(
  draw: IAutoMovieModelDraw<Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    source?: AutoMovieArchetypeControl.Source;
    reverse?: number;
  },
): IAutoMovieModelDeclaration<AutoMovieArchetypeControl.Affordance, Dimension> {
  const height = quantity<Dimension>("height");
  const head = quantity<Dimension>("head");
  const proud = quantity<Dimension>("proud");
  const bezel = scaled(FORM.bezel, proud);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "dial",
    name: "selector dial",
    draw,
    parts: [
      {
        id: "head",
        color: "#1d1d1d",
        shape: {
          type: "strut",
          radius: scaled(0.5, head),
          from: { part: null, offset: { y: height } },
          to: { part: null, offset: { y: height, z: bezel } },
        },
      },
      {
        id: "bar",
        color: "#e8e8e6",
        shape: {
          type: "box",
          width: scaled(FORM.width, head),
          height: scaled(FORM.length, head),
          depth: scaled(1 - FORM.bezel, proud),
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height, z: bezel } },
        child: { part: "bar", align: { z: "min" } },
      },
    ],
    joints: [
      {
        id: "dial",
        kind: "knob",
        grip: "precision",
        at: {
          part: null,
          offset: { y: height, z: proud },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("turn"),
        // The published head turns as far either way.
        reverse:
          params.source === "specimen" && params.reverse === undefined
            ? undefined
            : quantity<Dimension>("reverse"),
        carries: ["head", "bar"],
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
