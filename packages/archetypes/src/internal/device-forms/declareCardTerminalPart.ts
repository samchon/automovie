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
import { TERMINAL_KEYS } from "../payment-hardware/TERMINAL_KEYS";
import { pressedKeyBank } from "./pressedKeyBank";

type Measure = IObjectPart.Measure;

/** The keys by column and by row back from the front edge, as on a telephone. */
const KEYS = [
  ...TERMINAL_KEYS.digits.map(({ digit, column, back }) => ({
    name: `pin${digit}`,
    column,
    back,
  })),
  ...TERMINAL_KEYS.commands.map(({ id, column, back }) => ({ name: id, column, back })),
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
  const wide = (share: Measure): Measure => scaled<string>(share, width);
  const deep = (share: Measure): Measure => scaled<string>(share, depth);
  const high = (share: Measure): Measure => scaled<string>(share, height);

  const deckX: Measure = wide(scaled<never>(0.5, difference<never>(deck, 1)));
  const deckBase = sum<never>(base, chipGap);
  const wall: Measure = half(minus(width, slotWidth));
  const guideY: Measure = high(sum<never>(base, scaled<never>(0.5, chipGap)));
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
  const deckY: Measure = high(scaled<never>(0.5, sum<never>(1, deckBase)));
  const deckHeight: Measure = high(difference<never>(1, deckBase));
  const deckDepth = difference<never>(difference<never>(1, cover), paperGap);
  const railWidth = difference<never>(difference<never>(1, deck), swipeGap);
  const screenAt: IObjectPart.Point = [plus(deckX, wide(screen.x)), height, deep(scaled<never>(-1, screen.y))];
  const screenTop: Measure = high(sum<never>(1, scaled<never>(0.5, build.screenRise)));
  const keysZ: Measure = minus(deep(0.5), scaled<string>(2.5, keyPitch));
  const cap: Measure = scaled<string>(build.keyHeight, travel);
  const plate = (keys: number): Measure =>
    plus(scaled<string>(difference<never>(keys, 1), keyPitch), scaled<string>(sum<never>(1, scaled<never>(2, build.keypadRim)), keySize));
  const tearTop: IObjectPart.Point = [
    deckX,
    high(sum<never>(1, tearBar.rise)),
    minus(deep(difference<never>(cover, 0.5)), high(scaled<never>(0.5, tearBar.depth))),
  ];
  return declareObjectPart({
    kg,
    pieces: {
      base: housing([width, high(base), depth], [0, high(scaled<never>(0.5, base)), 0]),
      leftGuide: guide([wall, depth], minus(wide(0.5), half(wall)), 0),
      rightGuide: guide([wall, depth], minus(half(wall), wide(0.5)), 0),
      backGuide: guide([slotWidth, wall], 0, minus(half(wall), deep(0.5))),
      deck: housing(
        [wide(deck), deckHeight, deep(deckDepth)],
        [deckX, deckY, deep(scaled<never>(0.5, difference<never>(1, deckDepth)))],
      ),
      paperCover: housing(
        [wide(deck), deckHeight, deep(cover)],
        [deckX, deckY, deep(scaled<never>(0.5, difference<never>(cover, 1)))],
      ),
      swipeRail: housing(
        [wide(railWidth), high(rail), depth],
        [wide(scaled<never>(0.5, difference<never>(1, railWidth))), high(sum<never>(deckBase, scaled<never>(0.5, rail))), 0],
        wide(scaled<never>(0.2, railWidth)),
      ),
      screen: boxPiece([wide(screen.width), high(build.screenRise), deep(screen.height)], {
        matter: "glass",
        at: screenAt,
        bevel: high(scaled<never>(build.screenBevel, build.screenRise)),
      }),
      tearBar: boxPiece([slotWidth, high(tearBar.height), high(tearBar.depth)], {
        matter: "plastic",
        at: [tearTop[0], high(difference<never>(sum<never>(1, tearBar.rise), scaled<never>(0.5, tearBar.height))), tearTop[2]],
        bevel: high(scaled<never>(tearBar.bevel, tearBar.depth)),
      }),
      // The keys stand through this plate, and a pressed key does not sink below it.
      keypad: boxPiece([plate(3), travel, plate(4)], {
        matter: "plastic",
        drawn: true,
        at: [deckX, plus(height, half(travel)), keysZ],
      }),
    },
    components: {
      pin1Bank: pressedKeyBank(
        { at: [deckX, height, keysZ], width: plate(3), depth: plate(4) },
        { height: cap, stroke: travel, edge: scaled<string>(build.keyBevel, travel) },
        { width: keySize, depth: keySize },
        KEYS.map(({ name, column, back }) => ({
          name,
          control: name,
          site: `${name}Push`,
          x: scaled<string>(column, keyPitch),
          z: scaled<string>(difference<never>(2.5, back), keyPitch),
        })),
      ),
    },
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
        at: [wide(sum<never>(difference<never>(deck, 0.5), scaled<never>(0.5, swipeGap))), high(sum<never>(deckBase, rail)), 0],
        turn: BAR_LAYS["z+y"].site,
        surface: { type: "rectangle", width: depth, depth: wide(swipeGap) },
      },
      receiptMouth: {
        at: [deckX, height, deep(difference<never>(sum<never>(cover, scaled<never>(0.5, paperGap)), 0.5))],
        surface: { type: "rectangle", width: wide(deck), depth: deep(paperGap) },
      },
      tearBar: {
        at: tearTop,
        surface: { type: "span", length: slotWidth, radius: high(scaled<never>(0.5, tearBar.depth)) },
        matter: "plastic",
      },
    },
  });
}
