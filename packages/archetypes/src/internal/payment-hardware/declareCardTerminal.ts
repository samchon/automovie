import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;

/**
 * A card terminal lying on its back face, screen at the far end toward `-Z`
 * and keypad toward the user at `+Z`, so key one stands on the user's left.
 */
export function declareCardTerminal(
  params: AutoMovieArchetypePaymentHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const keySize = { dimension: "keySize" } as const;
  const keyPitch = { dimension: "keyPitch" } as const;
  const travel = { dimension: "travel" } as const;
  const slotWidth = { dimension: "slotWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const keys = [
    { id: "pin1", column: -1, back: 4 },
    { id: "pin2", column: 0, back: 4 },
    { id: "pin3", column: 1, back: 4 },
    { id: "pin4", column: -1, back: 3 },
    { id: "pin5", column: 0, back: 3 },
    { id: "pin6", column: 1, back: 3 },
    { id: "pin7", column: -1, back: 2 },
    { id: "pin8", column: 0, back: 2 },
    { id: "pin9", column: 1, back: 2 },
    { id: "pinCancel", column: -1, back: 1 },
    { id: "pin0", column: 0, back: 1 },
    { id: "pinEnter", column: 1, back: 1 },
  ] as const;
  const front = mul(0.5, depth);
  const screenZ = mul(-0.28, depth);
  const screenDepth = mul(0.3, depth);
  const slot = mul(0.12, height);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cardTerminal",
    name: "card terminal",
    draw,
    stands: true,
    parts: [
      boxPart("body", width, height, depth, "#26282c"),
      boxPart("screen", mul(0.8, width), slot, screenDepth, "#1d4a5c"),
      boxPart("chipSlot", slotWidth, slot, slot, "#050506"),
      boxPart("swipeSlot", slot, slot, mul(0.7, depth), "#050506"),
      boxPart("receiptSlot", slotWidth, slot, slot, "#050506"),
      boxPart("tearBar", slotWidth, slot, mul(0.4, slot), "#b9bcc2"),
      ...keys.map(({ id }) =>
        boxPart<Dimension>(`${id}Cap`, keySize, mul(2, travel), keySize, "#c9ccd0"),
      ),
    ],
    connections: [
      placeAt("body", {}, { y: "min" }),
      placeAt("screen", { y: height, z: screenZ }),
      placeAt("chipSlot", { y: mul(0.4, height), z: front }),
      placeAt("swipeSlot", { x: mul(0.5, width), y: mul(0.6, height) }),
      placeAt("receiptSlot", { y: height, z: sub(mul(1.5, slot), front) }),
      placeAt("tearBar", { y: add(height, mul(0.5, slot)), z: sub(mul(0.5, slot), front) }),
      ...keys.map(({ id, column, back }) =>
        placeAt<Dimension>(`${id}Cap`, {
          x: mul(column, keyPitch),
          y: height,
          z: sub(front, mul(back, keyPitch)),
        }),
      ),
    ],
    joints: keys.map(({ id }) => ({
      id,
      kind: "button" as const,
      at: {
        part: `${id}Cap`,
        align: { y: "max" as const },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      travel,
      carries: [`${id}Cap`],
      rides: null,
    })),
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: mul(0.5, depth),
      },
      {
        id: "tapZone",
        kind: "surface",
        direction: "normal",
        at: {
          part: "screen",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(0.8, width),
        depth: screenDepth,
      },
      {
        id: "pinKeys",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "max" },
          offset: { z: sub(front, mul(2.5, keyPitch)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: add(mul(2, keyPitch), keySize),
        depth: add(mul(3, keyPitch), keySize),
      },
      {
        id: "chipSlot",
        kind: "socket",
        direction: "along",
        at: {
          part: "chipSlot",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "swipeSlot",
        kind: "socket",
        direction: "along",
        at: {
          part: "swipeSlot",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "receiptSlot",
        kind: "socket",
        direction: "along",
        at: {
          part: "receiptSlot",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "tearBar",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "tearBar",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: slot,
        length: slotWidth,
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
