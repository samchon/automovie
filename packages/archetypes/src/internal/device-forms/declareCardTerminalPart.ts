import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../models/props/instrument/AutoMovieArchetypePaymentHardware";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pressedKeys } from "./pressedKeys";

type Measure = IObjectPart.Measure;

/** The keys by column and by row back from the front edge, as on a telephone. */
const KEYS = [
  ...[4, 3, 2].flatMap((back, row) =>
    [-1, 0, 1].map((column) => ({ name: `pin${3 * row + column + 2}`, column, back })),
  ),
  { name: "pinCancel", column: -1, back: 1 },
  { name: "pin0", column: 0, back: 1 },
  { name: "pinEnter", column: 1, back: 1 },
];

/**
 * A card terminal lying on its back, its screen toward `-Z` and its keys toward `+Z`.
 *
 * The housing stands round three open slots: the chip slot opens to the user, the swipe slot
 * runs between the deck and the rail at `+X`, and the receipt comes up between the deck and
 * the paper cover.
 */
export function declareCardTerminalPart(
  params: AutoMovieArchetypePaymentHardware.IPartParams,
  reference: typeof AutoMovieArchetypePaymentHardware.REFERENCE.cardTerminal,
  build: AutoMovieArchetypePaymentHardware.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { width, depth, height, keySize, keyPitch, travel, slotWidth } = size;
  const { base, chipGap, deck, swipeGap, rail, cover, paperGap, screen, tearBar } = build;
  const minus = (left: Measure, right: Measure): Measure => difference<string>(left, right);
  const plus = (left: Measure, right: Measure): Measure => sum<string>(left, right);
  const half = (value: Measure): Measure => scaled<string>(0.5, value);
  const wide = (share: number): Measure => scaled<string>(share, width);
  const deep = (share: number): Measure => scaled<string>(share, depth);
  const high = (share: number): Measure => scaled<string>(share, height);

  const deckX: Measure = wide((deck - 1) / 2);
  const deckBase: number = base + chipGap;
  const wall: Measure = half(minus(width, slotWidth));
  const guideY: Measure = high(base + chipGap / 2);
  const guide = (
    size2: readonly [Measure, Measure],
    x: Measure,
    z: Measure,
  ): IObjectPart.IPiece =>
    boxPiece([size2[0], high(chipGap), size2[1]], { matter: "plastic", at: [x, guideY, z] });
  const housing = (
    [x, y, z]: IObjectPart.Point,
    at: IObjectPart.Point,
    bevel: Measure = high(build.bevel),
  ): IObjectPart.IPiece => boxPiece([x, y, z], { matter: "plastic", at, bevel });
  const deckY: Measure = high((1 + deckBase) / 2);
  const deckHeight: Measure = high(1 - deckBase);
  const deckDepth: number = 1 - cover - paperGap;
  const railWidth: number = 1 - deck - swipeGap;
  const screenAt: IObjectPart.Point = [plus(deckX, wide(screen.x)), height, deep(-screen.y)];
  const screenTop: Measure = high(1 + 0.5 * build.screenRise);
  const keysZ: Measure = minus(deep(0.5), scaled<string>(2.5, keyPitch));
  const cap: Measure = scaled<string>(build.keyHeight, travel);
  const plate = (keys: number): Measure =>
    plus(scaled<string>(keys - 1, keyPitch), scaled<string>(1 + 2 * build.keypadRim, keySize));
  const tearTop: IObjectPart.Point = [
    deckX,
    high(1 + tearBar.rise),
    minus(deep(cover - 0.5), high(0.5 * tearBar.depth)),
  ];
  return declareObjectPart({
    kg,
    pieces: {
      base: housing([width, high(base), depth], [0, high(0.5 * base), 0]),
      leftGuide: guide([wall, depth], minus(wide(0.5), half(wall)), 0),
      rightGuide: guide([wall, depth], minus(half(wall), wide(0.5)), 0),
      backGuide: guide([slotWidth, wall], 0, minus(half(wall), deep(0.5))),
      deck: housing(
        [wide(deck), deckHeight, deep(deckDepth)],
        [deckX, deckY, deep(0.5 * (1 - deckDepth))],
      ),
      paperCover: housing(
        [wide(deck), deckHeight, deep(cover)],
        [deckX, deckY, deep(0.5 * (cover - 1))],
      ),
      swipeRail: housing(
        [wide(railWidth), high(rail), depth],
        [wide(0.5 * (1 - railWidth)), high(deckBase + 0.5 * rail), 0],
        wide(0.2 * railWidth),
      ),
      screen: boxPiece([wide(screen.width), high(build.screenRise), deep(screen.height)], {
        matter: "glass",
        at: screenAt,
        bevel: high(build.screenBevel * build.screenRise),
      }),
      tearBar: boxPiece([slotWidth, high(tearBar.height), high(tearBar.depth)], {
        matter: "plastic",
        at: [tearTop[0], high(1 + tearBar.rise - 0.5 * tearBar.height), tearTop[2]],
        bevel: high(tearBar.bevel * tearBar.depth),
      }),
      // The keys stand through this plate, and a pressed key does not sink below it.
      keypad: boxPiece([plate(3), travel, plate(4)], {
        matter: "plastic",
        drawn: true,
        at: [deckX, plus(height, half(travel)), keysZ],
      }),
    },
    components: pressedKeys(
      { at: [deckX, height, keysZ], width: plate(3), depth: plate(4) },
      { height: cap, stroke: travel, edge: scaled<string>(build.keyBevel, travel) },
      KEYS.map(({ name, column, back }) => ({
        name,
        control: name,
        site: name,
        x: scaled<string>(column, keyPitch),
        z: scaled<string>(2.5 - back, keyPitch),
        width: keySize,
        depth: keySize,
      })),
    ),
    sites: {
      grip: bodyGrip([0, half(height), 0], "z-y", depth, half(height), { matter: "plastic" }),
      tapZone: {
        at: [screenAt[0], screenTop, screenAt[2]],
        surface: { type: "rectangle", width: wide(screen.width), depth: deep(screen.height) },
        matter: "glass",
      },
      pinKeys: {
        at: [deckX, plus(height, cap), keysZ],
        surface: {
          type: "rectangle",
          width: plus(scaled<string>(2, keyPitch), keySize),
          depth: plus(scaled<string>(3, keyPitch), keySize),
        },
        matter: "plastic",
      },
      chipMouth: {
        at: [0, guideY, deep(0.5)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: slotWidth, depth: high(chipGap) },
      },
      swipeMouth: {
        at: [wide(deck - 0.5 + swipeGap / 2), high(deckBase + rail), 0],
        turn: BAR_LAYS["z+y"].site,
        surface: { type: "rectangle", width: depth, depth: wide(swipeGap) },
      },
      receiptMouth: {
        at: [deckX, height, deep(cover + paperGap / 2 - 0.5)],
        surface: { type: "rectangle", width: wide(deck), depth: deep(paperGap) },
      },
      tearBar: {
        at: tearTop,
        surface: { type: "span", length: slotWidth, radius: high(0.5 * tearBar.depth) },
        matter: "plastic",
      },
    },
  });
}
