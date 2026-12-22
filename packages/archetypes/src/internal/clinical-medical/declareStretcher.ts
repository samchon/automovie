import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/**
 * A carrying stretcher with its head at `-Z`: two poles with a canvas between
 * them, four hand grips beyond its ends and four short feet.
 */
export function declareStretcher(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const poleDiameter = { dimension: "poleDiameter" } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const thickness = { dimension: "thickness" } as const;
  const footHeight = { dimension: "footHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, poleDiameter);
  const side = mul(0.5, width);
  const end = mul(0.5, length);
  const poleY = add(footHeight, radius);
  const handles = [
    { id: "leftHeadHandle", x: side, z: sub(0, end), far: sub(sub(0, end), handleLength) },
    { id: "rightHeadHandle", x: mul(-0.5, width), z: sub(0, end), far: sub(sub(0, end), handleLength) },
    { id: "leftFootHandle", x: side, z: end, far: add(end, handleLength) },
    { id: "rightFootHandle", x: mul(-0.5, width), z: end, far: add(end, handleLength) },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stretcher",
    name: "stretcher",
    draw,
    stands: true,
    parts: [
      boxPart("canvas", width, thickness, length, "#4a6a4a"),
      ...[side, mul<Dimension>(-0.5, width)].map((x, index) => ({
        id: index === 0 ? "leftPole" : "rightPole",
        shape: {
          type: "strut" as const,
          radius,
          from: { part: null, offset: { x, y: poleY, z: sub(0, end) } },
          to: { part: null, offset: { x, y: poleY, z: end } },
        },
        color: "#8a8f96",
      })),
      ...handles.map(({ id, x, z, far }) => ({
        id: `${id}Grip`,
        shape: {
          type: "strut" as const,
          radius: mul<Dimension>(0.65, poleDiameter),
          from: { part: null, offset: { x, y: poleY, z } },
          to: { part: null, offset: { x, y: poleY, z: far } },
          round: true,
        },
        color: "#1c1c1f",
      })),
      ...handles.map(({ id, x, z }) => ({
        id: `${id}Foot`,
        shape: {
          type: "strut" as const,
          radius,
          from: { part: null, offset: { x, y: 0, z } },
          to: { part: null, offset: { x, y: poleY, z } },
        },
        color: "#55595f",
      })),
    ],
    connections: [placeAt("canvas", { y: poleY }, { y: "center" })],
    sites: [
      ...handles.map(({ id }) => ({
        id,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: `${id}Grip`,
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: mul<Dimension>(1.3, poleDiameter),
        length: handleLength,
      })),
      {
        id: "bedSurface",
        kind: "surface",
        at: {
          part: "canvas",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "aluminium" },
  };
}
