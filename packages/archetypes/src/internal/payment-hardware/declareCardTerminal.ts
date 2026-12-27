import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { pocketOutline } from "../device-parts/pocketOutline";
import { PAYMENT_COLORS } from "./PAYMENT_COLORS";

type Dimension = AutoMovieArchetypePaymentHardware.Dimension;

/** The digits from 1 up and then 0, by column and by row back from the front edge. */
const DIGITS = [
  ...[4, 3, 2].flatMap((back) => [-1, 0, 1].map((column) => ({ column, back }))),
  { column: 0, back: 1 },
];

/** The two keys beside the 0. */
const COMMANDS = [
  { id: "pinCancel", column: -1, color: "cancel" },
  { id: "pinEnter", column: 1, color: "enter" },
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
  const colors = { ...PAYMENT_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const keySize = quantity<Dimension>("keySize");
  const keyPitch = quantity<Dimension>("keyPitch");
  const travel = quantity<Dimension>("travel");
  const slotWidth = quantity<Dimension>("slotWidth");

  const {
    base,
    chipGap,
    deck,
    swipeGap,
    rail,
    cover,
    paperGap,
    screen,
    screenRise,
    tearBar,
  } = build;
  const front = scaled(0.5, depth);
  const deckWidth = scaled(deck, width);
  const deckX = scaled((deck - 1) / 2, width);
  const deckBase = scaled(base + chipGap, height);
  const deckHeight = scaled(1 - base - chipGap, height);
  const bevel = scaled(build.bevel, height);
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
  /** Where a key stands on the deck. */
  const key = (column: number, back: number) => ({
    part: null,
    offset: {
      x: sum<Dimension>(deckX, scaled(column, keyPitch)),
      y: height,
      z: difference<Dimension>(front, scaled(back, keyPitch)),
    },
  });
  const cap = (id: string, color: string) =>
    bevelledBlock<Dimension>(
      id,
      { x: keySize, y: keyHeight, z: keySize },
      scaled(build.keyBevel, travel),
      color,
    );
  const pressed = (part: string) => ({
    kind: "slider",
    axis: PRESSED,
    label: "button",
    at: { part, align: { y: "max" }, facing: up },
    travel,
    carries: [part],
    rides: null,
  } as const);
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
      },
    ],
    parts: [
      bevelledBlock(
        "base",
        { x: width, y: scaled(base, height), z: depth },
        bevel,
        colors.housing,
      ),
      extrudedPart(
        "chipGuide",
        pocketOutline(width, depth, scaled(0.5, difference(width, slotWidth))),
        scaled(chipGap, height),
        colors.slot,
      ),
      bevelledBlock(
        "deck",
        { x: deckWidth, y: deckHeight, z: scaled(1 - cover - paperGap, depth) },
        bevel,
        colors.deck,
      ),
      bevelledBlock(
        "paperCover",
        { x: deckWidth, y: deckHeight, z: scaled(cover, depth) },
        bevel,
        colors.housing,
      ),
      bevelledBlock(
        "swipeRail",
        { x: scaled(1 - deck - swipeGap, width), y: scaled(rail, height), z: depth },
        { operator: "min", left: bevel, right: scaled(0.2 * (1 - deck - swipeGap), width) },
        colors.housing,
      ),
      bevelledBlock(
        "screen",
        { x: screenWidth, y: scaled(screenRise, height), z: screenDepth },
        scaled(build.screenBevel * screenRise, height),
        colors.screen,
      ),
      bevelledBlock(
        "tearBar",
        {
          x: slotWidth,
          y: scaled(tearBar.height, height),
          z: scaled(tearBar.depth, height),
        },
        scaled(tearBar.bevel * tearBar.depth, height),
        colors.tearBar,
      ),
      {
        id: "keypad",
        shape: { type: "box", width: plate(3), height: travel, depth: plate(4) },
        color: colors.keypad,
      },
      cap("pin", colors.keys),
      ...COMMANDS.map(({ id, color }) => cap(`${id}Cap`, colors[color])),
    ],
    repeats: [
      {
        parts: ["pin"],
        course: { type: "places", places: DIGITS.map(({ column, back }) => key(column, back)) },
        numbers: DIGITS.map((_, index) => (index + 1) % DIGITS.length),
        separator: "",
        tail: "Cap",
        joints: [{ id: "pin", ...pressed("pin") }],
      },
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
          y: scaled(1 + tearBar.rise, height),
          z: scaled(cover - 0.5, depth),
        },
        { y: "max", z: "max" },
      ),
      placeAt(
        "keypad",
        { x: deckX, y: height, z: difference(front, scaled(2.5, keyPitch)) },
        { y: "min" },
      ),
      placeAt("pin", {}, { y: "min" }),
      ...COMMANDS.map(({ id, column }) => ({
        parent: key(column, 1),
        child: { part: `${id}Cap`, align: { y: "min" as const } },
      })),
    ],
    fits: [
      // The screen is half sunk into the deck's top face.
      { parts: ["deck", "screen"], depth: scaled(0.5 * screenRise, height) },
      // The tear bar is seated in the paper cover's upper edge.
      ...(tearBar.height > tearBar.rise
        ? [
            {
              parts: ["paperCover", "tearBar"],
              depth: scaled(tearBar.height - tearBar.rise, height),
            },
          ]
        : []),
      // Each key cap rises through the solid keypad plate.
      {
        parts: ["keypad", "pin", ...COMMANDS.map(({ id }) => `${id}Cap`)],
        depth: scaled(0.5, travel),
      },
    ],
    joints: COMMANDS.map(({ id }) => ({ id, ...pressed(`${id}Cap`) })),
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "base",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: width,
        length: depth,
      },
      {
        id: "tapZone",
        at: { part: "screen", align: { y: "max" }, facing: up },
        width: screenWidth,
        depth: screenDepth,
      },
      {
        id: "pinKeys",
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
        id: "chipMouth",
        at: {
          part: null,
          offset: { y: scaled(base + chipGap / 2, height), z: front },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "swipeMouth",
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
        // The receipt is a sheet of its own, which a staging slides up out of the
        // slot.
        id: "receiptMouth",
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
        symmetry: "none",
        at: { part: "tearBar", align: { y: "max" }, facing: up },
        aperture: scaled(tearBar.depth, height),
        length: slotWidth,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}
