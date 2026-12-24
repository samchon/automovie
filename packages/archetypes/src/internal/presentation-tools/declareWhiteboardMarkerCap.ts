import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { PRESENTATION_COLORS } from "./PRESENTATION_COLORS";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const LYING = { z: -90 } as const;

/** A marker's hollow cap lying along `+X`, open toward `-X`. */
export function declareWhiteboardMarkerCap(
  params: AutoMovieArchetypePresentationTools.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  build: AutoMovieArchetypePresentationTools.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const painted = { ...PRESENTATION_COLORS, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const capLength = quantity<Dimension>("capLength");
  const radius = scaled(0.5, diameter);
  const half = scaled(0.5, capLength);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "whiteboardMarkerCap",
    name: "whiteboard marker cap",
    draw,
    stands: true,
    parts: [
      roundPart(
        "wall",
        radius,
        capLength,
        painted.ink,
        scaled(build.bore, radius),
      ),
      roundPart("end", radius, scaled(build.capEnd, diameter), painted.ink),
    ],
    connections: [
      placeAt("wall", { x: scaled(-1, half) }, undefined, LYING),
      placeAt("end", { x: half }, undefined, LYING),
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "wall",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: diameter,
        length: capLength,
      },
      {
        id: "seat",
        at: {
          part: "wall",
          axes: "model",
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
