import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

/** The keys by column and row; the user's left is `-X`. */
const KEYS = [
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

/**
 * A wall keypad facing `+Z`, its mount face at Z zero, with a card reader above
 * its keys.
 */
export function declareKeypad(
  params: AutoMovieArchetypeAccessHardware.IParams,
  build: AutoMovieArchetypeAccessHardware.IBuild,
  colors: typeof AutoMovieArchetypeAccessHardware.COLORS,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const plateWidth = quantity<Dimension>("plateWidth");
  const plateHeight = quantity<Dimension>("plateHeight");
  const plateDepth = quantity<Dimension>("plateDepth");
  const keySize = quantity<Dimension>("keySize");
  const keyPitch = quantity<Dimension>("keyPitch");
  const readerWidth = scaled(build.readerWidth, plateWidth);
  const caps: readonly string[] = KEYS.map(({ id }) => `${id}Cap`);
  const front = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "keypad",
    name: "access keypad",
    draw,
    parts: [
      bevelledBlock(
        "plate",
        { x: plateWidth, y: plateHeight, z: plateDepth },
        scaled(build.housingBevel, plateDepth),
        colors.housing,
      ),
      bevelledBlock(
        "cardReader",
        { x: readerWidth, y: keySize, z: scaled(build.readerHeight, keySize) },
        scaled(build.readerBevel, keySize),
        colors.reader,
      ),
      ...KEYS.map(({ id }) =>
        bevelledBlock<Dimension>(
          `${id}Cap`,
          { x: keySize, y: keySize, z: scaled(build.keyHeight, keySize) },
          scaled(build.keyBevel, keySize),
          id === "enterKey" ? colors.enter : colors.key,
        ),
      ),
    ],
    connections: [
      placeAt("plate", {}, { z: "min" }),
      placeAt(
        "cardReader",
        { y: scaled(2, keyPitch), z: plateDepth },
        { z: "min" },
      ),
      ...KEYS.map(({ id, column, row }) =>
        placeAt<Dimension>(
          `${id}Cap`,
          {
            x: scaled(column, keyPitch),
            y: scaled(row, keyPitch),
            z: plateDepth,
          },
          { z: "min" },
        ),
      ),
    ],
    // Neighbouring keys stand a tenth of a key apart, and all clear the reader.
    relations: [
      {
        type: "apart",
        things: caps,
        from: [...caps, "cardReader"],
        distance: scaled(0.1, keySize),
      },
    ],
    joints: KEYS.map(({ id }) => ({
      id,
      kind: "slider" as const,
      axis: PRESSED,
      label: "button",
      at: { part: `${id}Cap`, align: { z: "max" as const }, facing: front },
      travel: quantity<Dimension>("travel"),
      carries: [`${id}Cap`],
      rides: null,
    })),
    sites: touching([
      {
        id: "cardZone",
        at: { part: "cardReader", align: { z: "max" }, facing: front },
        width: readerWidth,
        depth: keySize,
      },
      {
        id: "mountPlane",
        at: {
          part: "plate",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: plateWidth,
        depth: plateHeight,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
