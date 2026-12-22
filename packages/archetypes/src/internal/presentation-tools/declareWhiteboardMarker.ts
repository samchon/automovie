import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const LYING = { z: -90 } as const;

/**
 * A marker lying along `+X`, its felt tip in a neck at that end under a hollow
 * cap. The cap pulls off along `+X`, past the tip's end.
 */
export function declareWhiteboardMarker(
  params: AutoMovieArchetypePresentationTools.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const tipLength = quantity<Dimension>("tipLength");
  const capLength = quantity<Dimension>("capLength");
  const radius = scaled(0.5, diameter);
  const front = scaled(0.5, length);
  const neck = scaled(0.4, tipLength);
  const capEnd = scaled(0.12, diameter);
  const across = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "whiteboardMarker",
    name: "whiteboard marker",
    draw,
    stands: true,
    parts: [
      roundPart("barrel", radius, length, "#e8e9ec"),
      roundPart("neck", scaled(0.7, radius), neck, "#2b2d31"),
      {
        id: "tip",
        shape: {
          type: "tube",
          segments: 16,
          stations: [
            { y: 0, outer: scaled(0.4, radius) },
            {
              y: scaled(0.6, tipLength),
              outer: scaled(0.25, radius),
            },
          ],
        },
        color: "#1f4fa8",
      },
      roundPart("cap", radius, capLength, "#1f4fa8", scaled(0.8, radius)),
      roundPart("capEnd", radius, capEnd, "#1f4fa8"),
    ],
    connections: [
      placeAt("barrel", { x: scaled(-1, front) }, undefined, LYING),
      placeAt("neck", { x: front }, undefined, LYING),
      placeAt("tip", { x: sum(front, neck) }, undefined, LYING),
      placeAt("cap", { x: front }, undefined, LYING),
      placeAt("capEnd", { x: sum(front, capLength) }, undefined, LYING),
    ],
    joints: [
      {
        id: "cap",
        kind: "slider",
        at: { part: "cap", axes: "model", facing: across },
        travel: capLength,
        carries: ["cap", "capEnd"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "barrel",
          axes: "model",
          align: { y: "center" },
          facing: across,
        },
        grip: "precision",
        aperture: diameter,
        length: scaled(0.5, length),
      },
      {
        id: "tip",
        kind: "surface",
        direction: "normal",
        at: {
          part: "tip",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: scaled(0.5, radius),
        depth: scaled(0.5, radius),
      },
      {
        id: "capGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cap",
          axes: "model",
          align: { y: "center" },
          facing: across,
        },
        rides: "cap",
        grip: "precision",
        aperture: diameter,
        length: scaled(0.8, capLength),
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
