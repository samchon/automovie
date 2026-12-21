import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { VALVE_MODELS } from "./VALVE_MODELS";
import { VALVE_UNITS } from "./VALVE_UNITS";

const IRON = "#4d5357";

/** The handwheel and its spokes turn on the stem, above a hollow pipe. */
export function createValve(
  params: AutoMovieArchetypeValve.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeValve.Affordance, AutoMovieArchetypeValve.Dimension> {
  const { pipeLength, pipeWall, bonnetDiameter, bonnetHeight, stemDiameter, rimDiameter, spokeDiameter } = params;
  const inner = { operator: "*", left: 0.5, right: { dimension: "bore" } } as const;
  const outer = { operator: "+", left: inner, right: pipeWall } as const;
  const radius = { operator: "*", left: 0.5, right: { dimension: "wheel" } } as const;
  const centre = { operator: "-", left: radius, right: rimDiameter / 2 } as const;
  const reach = { operator: "-", left: radius, right: rimDiameter } as const;
  const hub = { part: "stem", align: { y: "max" }, axes: "model", turn: {} } as const;
  const spokes = [0, 90, 180, 270].map((y) => ({
    id: `spoke-${y}`,
    shape: {
      type: "strut", radius: spokeDiameter / 2,
      from: { ...hub, turn: { y }, reach: { x: stemDiameter / 2 } },
      to: { ...hub, turn: { y }, reach: { x: reach } },
    },
    color: "#c8102e",
  }) as const);
  return {
    id: params.id ?? "valve",
    type: "model",
    location: params.location,
    name: "gate valve",
    draw: {
      family: "valve",
      units: VALVE_UNITS,
      seed,
      fixed: { mass: params.mass },
      limits: {
        mass: { minimum: 0, maximum: params.maximumMass, unit: "kg", open: "minimum", required: true, source: "Installed support rating" },
      },
      choices: {
        model: {
          value: params.model,
          options: {
            "4in": { figures: VALVE_MODELS["4in"] },
            "6in": { figures: VALVE_MODELS["6in"] },
          },
        },
      },
      constraints: [
        { terms: { height: 1, bore: -0.5 }, minimum: pipeWall + bonnetHeight + rimDiameter / 2, reason: "The wheel clears the bonnet." },
        { terms: { wheel: 1 }, minimum: stemDiameter + 2 * rimDiameter, reason: "The rim surrounds the stem." },
      ],
    },
    parts: [
      {
        id: "pipe", color: IRON, surface: "steel",
        shape: {
          type: "tube", segments: 32,
          stations: [-pipeLength / 2, pipeLength / 2].map((y) => ({ y, inner, outer })),
        },
      },
      {
        id: "bonnet", color: IRON,
        shape: { type: "cylinder", radius: bonnetDiameter / 2, height: bonnetHeight },
      },
      {
        id: "stem", color: "#b9bec4",
        shape: {
          type: "strut", radius: stemDiameter / 2,
          from: { part: "bonnet", align: { y: "max" } },
          to: { part: "pipe", axes: "model", offset: { y: { dimension: "height" } } },
        },
      },
      {
        id: "rim", color: "#c8102e",
        shape: { type: "torus", radius: centre, tube: rimDiameter / 2, sides: 12, segments: 32 },
      },
      ...spokes,
    ],
    connections: [
      { parent: { part: null, offset: { y: outer }, turn: { z: -90 } }, child: { part: "pipe" } },
      { parent: { part: "pipe", axes: "model", offset: { y: outer }, turn: {} }, child: { part: "bonnet", align: { y: "min" } } },
      { parent: hub, child: { part: "rim" } },
    ],
    joints: [{
      id: "wheel", kind: "wheel", at: hub, grip: "power", radius,
      carries: ["rim", ...spokes.map(({ id }) => id)],
    }],
    physics: { mass: { dimension: "mass" }, material: "steel", rests: "steel" },
  };
}
