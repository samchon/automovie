import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { pocketOutline } from "../device-parts/pocketOutline";

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;

/** The keys by column and by row back from the front edge. */
const KEYS = [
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

/**
 * A card terminal lying on its back face, screen at the far end toward `-Z`
 * and keypad toward the user at `+Z`, so key one stands on the user's left. What
 * the screen shows belongs to the renderer.
 *
 * Its housing is built round three open slots: the chip slot is the gap a
 * U-shaped layer leaves toward the user, the swipe slot runs between the deck
 * and a rail on the right, and the receipt comes up between the deck and the
 * paper cover.
 */
export function declareCardTerminal(
  params: AutoMovieArchetypePaymentHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  build: AutoMovieArchetypePaymentHardware.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePaymentHardware.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const keySize = quantity<Dimension>("keySize");
  const keyPitch = quantity<Dimension>("keyPitch");
  const travel = quantity<Dimension>("travel");
  const slotWidth = quantity<Dimension>("slotWidth");

  const { base, chipGap, deck, swipeGap, rail, cover, paperGap, screen } = build;
  const front = scaled(0.5, depth);
  const deckWidth = scaled(deck, width);
  const deckX = scaled((deck - 1) / 2, width);
  const deckBase = scaled(base + chipGap, height);
  const deckHeight = scaled(1 - base - chipGap, height);
  const bevel = scaled(0.05, height);
  const screenWidth = scaled(screen.width, width);
  const screenDepth = scaled(screen.height, depth);
  const keyHeight = scaled(build.keyHeight, travel);
  // The keys stand through a plate that a pressed key does not sink below.
  const plate = (keys: number) =>
    sum(scaled(keys - 1, keyPitch), scaled(1 + 2 * build.keypadRim, keySize));
  const up = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cardTerminal",
    name: "card terminal",
    draw,
    stands: true,
    relations: [
      { type: "on", things: ["keypad"], of: "deck" },
      { type: "apart", things: ["keypad", "pin2Cap"], from: ["screen"] },
      {
        // One pitch parts the columns and the rows, so one key answers for all.
        type: "apart",
        things: ["pin1Cap"],
        from: ["pin2Cap", "pin4Cap"],
        distance: scaled(build.keyGap, keySize),
      },
    ],
    parts: [
      bevelledBlock(
        "base",
        { x: width, y: scaled(base, height), z: depth },
        bevel,
        "#26282c",
      ),
      extrudedPart(
        "chipGuide",
        pocketOutline(width, depth, scaled(0.5, difference(width, slotWidth))),
        scaled(chipGap, height),
        "#101113",
      ),
      bevelledBlock(
        "deck",
        { x: deckWidth, y: deckHeight, z: scaled(1 - cover - paperGap, depth) },
        bevel,
        "#2e3136",
      ),
      bevelledBlock(
        "paperCover",
        { x: deckWidth, y: deckHeight, z: scaled(cover, depth) },
        bevel,
        "#26282c",
      ),
      bevelledBlock(
        "swipeRail",
        { x: scaled(1 - deck - swipeGap, width), y: scaled(rail, height), z: depth },
        scaled(0.01, width),
        "#26282c",
      ),
      bevelledBlock(
        "screen",
        { x: screenWidth, y: scaled(0.06, height), z: screenDepth },
        scaled(0.012, height),
        "#1d4a5c",
      ),
      bevelledBlock(
        "tearBar",
        { x: slotWidth, y: scaled(0.12, height), z: scaled(0.04, height) },
        scaled(0.009, height),
        "#b9bcc2",
      ),
      {
        id: "keypad",
        shape: { type: "box", width: plate(3), height: travel, depth: plate(4) },
        color: "#1b1d20",
      },
      ...KEYS.map(({ id }) =>
        bevelledBlock<Dimension>(
          `${id}Cap`,
          { x: keySize, y: keyHeight, z: keySize },
          scaled(0.5, travel),
          id === "pinCancel"
            ? "#b8433d"
            : id === "pinEnter"
              ? "#4f9a5b"
              : "#c9ccd0",
        ),
      ),
    ],
    connections: [
      placeAt("base", {}, { y: "min" }),
      placeAt("chipGuide", { y: scaled(base + chipGap / 2, height) }, undefined, { x: 90 }),
      placeAt(
        "deck",
        { x: deckX, y: deckBase, z: front },
        { y: "min", z: "max" },
      ),
      placeAt(
        "paperCover",
        { x: deckX, y: deckBase, z: scaled(-1, front) },
        { y: "min", z: "min" },
      ),
      placeAt(
        "swipeRail",
        { x: scaled(0.5, width), y: deckBase },
        { x: "max", y: "min" },
      ),
      placeAt("screen", {
        x: sum(deckX, scaled(screen.x, width)),
        y: height,
        z: scaled(-screen.y, depth),
      }),
      placeAt(
        "tearBar",
        {
          x: deckX,
          y: scaled(1.05, height),
          z: scaled(cover - 0.5, depth),
        },
        { y: "max", z: "max" },
      ),
      placeAt(
        "keypad",
        { x: deckX, y: height, z: difference(front, scaled(2.5, keyPitch)) },
        { y: "min" },
      ),
      ...KEYS.map(({ id, column, back }) =>
        placeAt<Dimension>(
          `${id}Cap`,
          {
            x: sum(deckX, scaled(column, keyPitch)),
            y: height,
            z: difference(front, scaled(back, keyPitch)),
          },
          { y: "min" },
        ),
      ),
    ],
    joints: KEYS.map(({ id }) => ({
      id,
      kind: "button" as const,
      at: { part: `${id}Cap`, align: { y: "max" as const }, facing: up },
      travel,
      carries: [`${id}Cap`],
      rides: null,
    })),
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "base",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: scaled(0.6, depth),
      },
      {
        id: "tapZone",
        kind: "surface",
        direction: "normal",
        at: { part: "screen", align: { y: "max" }, facing: up },
        width: screenWidth,
        depth: screenDepth,
      },
      {
        id: "pinKeys",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: {
            x: deckX,
            y: sum(height, keyHeight),
            z: difference(front, scaled(2.5, keyPitch)),
          },
          facing: up,
        },
        width: sum(scaled(2, keyPitch), keySize),
        depth: sum(scaled(3, keyPitch), keySize),
      },
      {
        id: "chipSlot",
        kind: "socket",
        at: {
          part: null,
          offset: { y: scaled(base + chipGap / 2, height), z: front },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "swipeSlot",
        kind: "socket",
        at: {
          part: null,
          offset: {
            x: scaled(deck - 0.5 + swipeGap / 2, width),
            y: scaled(base + chipGap + rail, height),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        // @todo The compiler has no strip that lengthens off a roll. One then
        //   comes up here; until then the receipt is a sheet of its own that a
        //   scene stands in the slot.
        id: "receiptSlot",
        kind: "socket",
        direction: "along",
        at: {
          part: null,
          offset: {
            x: deckX,
            y: height,
            z: scaled(cover + paperGap / 2 - 0.5, depth),
          },
          facing: up,
        },
      },
      {
        id: "tearBar",
        kind: "bar",
        symmetry: "none",
        at: { part: "tearBar", align: { y: "max" }, facing: up },
        grip: "precision",
        aperture: scaled(0.04, height),
        length: slotWidth,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
