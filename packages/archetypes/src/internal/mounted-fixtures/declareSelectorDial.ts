import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { DIAL_BUILD } from "./DIAL_BUILD";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";

/** A round bezel with a bar across it, upright at rest, that turns as one. */
export function declareSelectorDial(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeControl.IDialParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeControl.Affordance, Dimension> {
  const colors = { ...FIXTURE_COLORS.dial, ...params.colors };
  const build = { ...DIAL_BUILD, ...params.build };
  const height = quantity<Dimension>("height");
  const head = quantity<Dimension>("head");
  const proud = quantity<Dimension>("proud");
  const bezel = scaled(build.bezel, proud);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "dial",
    name: "selector dial",
    draw,
    parts: [
      {
        id: "head",
        color: colors.head,
        shape: {
          type: "strut",
          radius: scaled(0.5, head),
          from: { part: null, offset: { y: height } },
          to: { part: null, offset: { y: height, z: bezel } },
        },
      },
      {
        id: "bar",
        color: colors.bar,
        shape: {
          type: "box",
          width: scaled(build.barWidth, head),
          height: scaled(build.barLength, head),
          depth: difference(proud, bezel),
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
        kind: "hinge",
        label: "knob",
        at: {
          part: null,
          offset: { y: height, z: proud },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("turn"),
        reverse: quantity<Dimension>("reverse"),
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

type Dimension = AutoMovieArchetypeControl.Dimension;
