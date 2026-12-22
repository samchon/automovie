import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/**
 * A marker lying along `+X` with its felt tip at that end, under a cap that
 * pulls off along `+X`.
 */
export function declareWhiteboardMarker(
  params: AutoMovieArchetypePresentationTools.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const tipLength = { dimension: "tipLength" } as const;
  const capLength = { dimension: "capLength" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, diameter);
  const front = mul(0.5, length);
  const capRadius = mul(1.08, radius);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "whiteboardMarker",
    name: "whiteboard marker",
    draw,
    stands: true,
    parts: [
      roundPart("barrel", radius, length, "#e8e9ec"),
      {
        id: "tip",
        shape: {
          type: "tube",
          segments: 16,
          stations: [
            { y: 0, outer: mul(0.45, radius) },
            { y: tipLength, outer: mul(0.2, radius) },
          ],
        },
        color: "#1f4fa8",
      },
      roundPart("cap", capRadius, capLength, "#1f4fa8", mul(0.6, radius)),
      roundPart("capEnd", capRadius, mul(0.15, diameter), "#1f4fa8"),
    ],
    connections: [
      placeAt("barrel", { x: sub(0, front) }, undefined, { z: -90 }),
      placeAt("tip", { x: front }, undefined, { z: -90 }),
      placeAt("cap", { x: front }, undefined, { z: -90 }),
      placeAt("capEnd", { x: add(front, capLength) }, undefined, { z: -90 }),
    ],
    joints: [
      {
        id: "cap",
        kind: "slider",
        at: {
          part: "cap",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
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
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: mul(0.5, length),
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
        width: mul(0.4, radius),
        depth: mul(0.4, radius),
      },
      {
        id: "capGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cap",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: mul(2, capRadius),
        length: capLength,
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
