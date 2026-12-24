import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

/**
 * A lever turning about an axis straight out of its panel: a hub whose arm
 * leans off the panel to a ball.
 */
export function declareControl(
  draw: IAutoMovieModelDraw<Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    turn?: number;
    reverse?: number;
  },
): IAutoMovieModelDeclaration<AutoMovieArchetypeControl.Affordance, Dimension> {
  const steel: string = "#2b2b2e";
  const bore = quantity<Dimension>("bore");
  const length = quantity<Dimension>("length");
  const half = (dimension: "hub" | "arm" | "knob" | "bore") =>
    scaled(0.5, quantity<Dimension>(dimension));
  const axis = (
    z: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part: null,
    offset: { y: quantity<Dimension>("height"), z },
  });
  const carried = {
    id: "shaft",
    at: {
      ...axis(0),
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
    },
    carries: ["hub", "arm", "ball"],
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lever",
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
            turn: { x: quantity<Dimension>("rise") },
            reach: { y: length },
          },
        },
      },
      {
        id: "ball",
        color: "#1d1d1d",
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
      // Without a stop the lever turns all the way round.
      params.turn === undefined && params.reverse === undefined
        ? { ...carried, kind: "crank", radius: quantity<Dimension>("radius") }
        : {
            ...carried,
            kind: "knob",
            travel:
              params.turn === undefined
                ? undefined
                : quantity<Dimension>("turn"),
            reverse:
              params.reverse === undefined
                ? undefined
                : quantity<Dimension>("reverse"),
          },
    ],
    sites: touching([
      {
        id: "knob",
        kind: "handle",
        symmetry: "round",
        grip: "power",
        at: {
          part: "ball",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        aperture: quantity<Dimension>("knob"),
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = AutoMovieArchetypeControl.Dimension;
