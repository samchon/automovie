import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

/**
 * A wall keypad facing `+Z`, its mount face at Z zero. A user faces it from the
 * front, so key one stands on the user's left, toward `-X`.
 */
export function declareKeypad(
  params: AutoMovieArchetypeAccessHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const plateWidth = { dimension: "plateWidth" } as const;
  const plateHeight = { dimension: "plateHeight" } as const;
  const plateDepth = { dimension: "plateDepth" } as const;
  const keySize = { dimension: "keySize" } as const;
  const keyPitch = { dimension: "keyPitch" } as const;
  const travel = { dimension: "travel" } as const;
  const mass = { dimension: "mass" } as const;
  const keys = [
    { id: "keys1", column: -1, row: 1 },
    { id: "keys2", column: 0, row: 1 },
    { id: "keys3", column: 1, row: 1 },
    { id: "keys4", column: -1, row: 0 },
    { id: "keys5", column: 0, row: 0 },
    { id: "keys6", column: 1, row: 0 },
    { id: "keys7", column: -1, row: -1 },
    { id: "keys8", column: 0, row: -1 },
    { id: "keys9", column: 1, row: -1 },
    { id: "keys0", column: 0, row: -2 },
    { id: "enterKey", column: 1, row: -2 },
  ] as const;
  const face = add(plateDepth, mul(0.1, keySize));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "keypad",
    name: "access keypad",
    draw,
    parts: [
      boxPart("plate", plateWidth, plateHeight, plateDepth, "#3a3d42"),
      ...keys.map(({ id }) =>
        boxPart<Dimension>(`${id}Cap`, keySize, keySize, mul(0.2, keySize), "#c9ccd0"),
      ),
    ],
    connections: [
      placeAt("plate", { z: mul(0.5, plateDepth) }),
      ...keys.map(({ id, column, row }) =>
        placeAt<Dimension>(`${id}Cap`, {
          x: mul(column, keyPitch),
          y: mul(row, keyPitch),
          z: face,
        }),
      ),
    ],
    joints: keys.map(({ id }) => ({
      id,
      kind: "button" as const,
      at: {
        part: `${id}Cap`,
        align: { z: "max" as const },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      travel,
      carries: [`${id}Cap`],
      rides: null,
    })),
    sites: [
      {
        id: "cardZone",
        kind: "surface",
        direction: "normal",
        at: {
          part: "plate",
          align: { z: "max" },
          offset: { y: mul(2, keyPitch) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: plateWidth,
        depth: keySize,
      },
      {
        id: "mountPlane",
        kind: "surface",
        direction: "normal",
        at: {
          part: "plate",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: plateWidth,
        depth: plateHeight,
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
