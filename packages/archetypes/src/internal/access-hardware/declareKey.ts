import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

/** A flat key lying along `+X`, its round-cut bow at the origin end. */
export function declareKey(
  params: AutoMovieArchetypeAccessHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const bowSize = { dimension: "bowSize" } as const;
  const bladeLength = { dimension: "bladeLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const keyThickness = { dimension: "keyThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const half = mul(0.5, bowSize);
  const hole = mul(0.2, bowSize);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "key",
    name: "key",
    draw,
    stands: true,
    parts: [
      {
        id: "bow",
        shape: {
          type: "extrusion",
          outer: [
            { x: sub(0, half), y: sub(0, hole) },
            { x: sub(0, hole), y: sub(0, half) },
            { x: hole, y: sub(0, half) },
            { x: half, y: sub(0, hole) },
            { x: half, y: hole },
            { x: hole, y: half },
            { x: sub(0, hole), y: half },
            { x: sub(0, half), y: hole },
          ],
          holes: [
            [
              { x: sub(0, hole), y: sub(0, mul(0.5, hole)) },
              { x: sub(0, mul(0.5, hole)), y: sub(0, hole) },
              { x: mul(0.5, hole), y: sub(0, hole) },
              { x: hole, y: sub(0, mul(0.5, hole)) },
              { x: hole, y: mul(0.5, hole) },
              { x: mul(0.5, hole), y: hole },
              { x: sub(0, mul(0.5, hole)), y: hole },
              { x: sub(0, hole), y: mul(0.5, hole) },
            ],
          ],
          depth: keyThickness,
        },
        color: "#c8a24a",
      },
      boxPart("blade", bladeLength, keyThickness, bladeWidth, "#b9bcc2"),
    ],
    connections: [
      placeAt("bow", {}, undefined, { x: 90 }),
      placeAt("blade", { x: add(half, mul(0.5, bladeLength)) }),
    ],
    sites: [
      {
        id: "bowGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "bow",
          axes: "model",
          offset: { x: sub(0, mul(0.3, bowSize)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: keyThickness,
        length: bowSize,
      },
      {
        id: "bladeTip",
        kind: "socket",
        direction: "along",
        at: {
          part: "blade",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "bladeAxis",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "blade",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: keyThickness,
        length: bladeLength,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
