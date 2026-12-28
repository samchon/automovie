import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeKeyBank } from "../../models/music/AutoMovieArchetypeKeyBank";
import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import type { IPianoKeySizes } from "./IPianoKeySizes";
import { listPianoKeys } from "./listPianoKeys";
import { pianoKeyPart } from "./pianoKeyPart";

type Measure = IObjectPart.Measure;

/** The pedals from the bass side, and where each stands in units of the damper pedal's `right`. */
const PEDALS = [
  { name: "soft", side: -1, from: 2 },
  { name: "middle", side: 0, from: 3 },
  { name: "damper", side: 1, from: 1 },
] as const;

/** Radius to which high detail works an edge, a share of the board's thickness. */
const EDGE: number = 0.15;

/**
 * An upright piano with its back on `Z = 0`, its keyboard toward `+Z` and the bass at `-X`.
 *
 * The case is hollow. The keys are banks of {@link AutoMovieArchetypeKeyBank}, one for each
 * shape of key. The lower panel is made of the boards round the slots of the pedals' levers.
 */
export function declareUprightPianoPart(
  params: AutoMovieArchetypeUprightPiano.IPartParams,
  reference: typeof AutoMovieArchetypeUprightPiano.REFERENCE,
  standard: Readonly<AutoMovieArchetypeUprightPiano.IBuild>,
): IAutoMoviePartAssembly {
  const { pedal: referencePedal, ...referenceSizes } = reference;
  const build: AutoMovieArchetypeUprightPiano.IBuild = { ...standard, ...params.build };
  const { fall: _fall, open: _open, ...made } = params.build ?? {};
  const { size, kg } = ownSizes(referenceSizes, params, [
    params.pedal,
    ...Object.values(made),
  ]);
  const { width, height, keyHeight, keyLength, blackRise, cheek, fallboard, dip, white } = size;
  const pedal: Readonly<Record<keyof AutoMovieArchetypeUprightPiano.IPedal, Measure>> = {
    ...referencePedal,
    ...params.pedal,
  };
  const { panel, back, play } = build;

  const minus = (left: Measure, right: Measure): Measure => difference<string>(left, right);
  const plus = (left: Measure, right: Measure): Measure => sum<string>(left, right);
  const half = (value: Measure): Measure => scaled<string>(0.5, value);
  const middle = (from: Measure, to: Measure): Measure => half(plus(from, to));

  const body: Measure = minus(size.depth, keyLength);
  const between: Measure = minus(width, 2 * panel);
  const wall: Measure = minus(height, panel);
  const sill: Measure = minus(keyHeight, white);
  const bed: Measure = minus(sill, dip);
  const crest: Measure = plus(keyHeight, blackRise);
  const hinge: Measure = plus(crest, fallboard);
  const step: Measure = scaled<string>(1 / 7, size.octave);
  const groups = listPianoKeys(build.keys, build.lowest);
  const whites: number = groups
    .filter(({ cut }) => cut !== null)
    .reduce((total, { keys }) => total + keys.length, 0);
  const keyboard: Measure = scaled<string>(whites, step);
  const inner: Measure = minus(half(width), cheek);
  const keysMiddle: Measure = plus(body, half(keyLength));

  /** A wooden board between two corners. */
  const board = (
    [x0, y0, z0]: IObjectPart.Point,
    [x1, y1, z1]: IObjectPart.Point,
    more: { readonly on?: string; readonly bevel?: Measure } = {},
  ): IObjectPart.IPiece =>
    boxPiece([minus(x1, x0), minus(y1, y0), minus(z1, z0)], {
      matter: "wood",
      at: [middle(x0, x1), middle(y0, y1), middle(z0, z1)],
      ...more,
    });
  /** The same board at the treble and at the bass side. */
  const pair = (
    name: string,
    [x0, x1]: readonly [Measure, Measure],
    [y0, y1]: readonly [Measure, Measure],
    [z0, z1]: readonly [Measure, Measure],
  ): Record<string, IObjectPart.IPiece> => {
    const minusX = (x: Measure): Measure => scaled<string>(-1, x);
    const bevel: Measure = EDGE * panel;
    return {
      [`left${name}`]: board([x0, y0, z0], [x1, y1, z1], { bevel }),
      [`right${name}`]: board([minusX(x1), y0, z0], [minusX(x0), y1, z1], { bevel }),
    };
  };

  const side: Measure = half(between);
  const front: Measure = minus(body, panel);
  const slotFoot: Measure = minus(minus(pedal.restHeight, pedal.thickness), play);
  const slotHead: Measure = plus(pedal.restHeight, play);
  const pedals = PEDALS.filter(({ from }) => build.pedals >= from).map((each) => ({
    ...each,
    x: scaled<string>(each.side, pedal.right),
    hinge: `${each.name}PedalHinge`,
  }));
  const neck: Measure = scaled<string>(build.neck, pedal.width);
  const slot: Measure = plus(half(neck), play);
  // The boards between the slots, from the bass side.
  const edges: readonly Measure[] = [
    scaled<string>(-1, side),
    ...pedals.flatMap(({ x }) => [minus(x, slot), plus(x, slot)]),
    side,
  ];
  const stiles = Array.from({ length: pedals.length + 1 }, (_, index) => [
    `lowerPanelStile${index + 1}`,
    board([edges[2 * index]!, slotFoot, front], [edges[2 * index + 1]!, slotHead, body]),
  ]);

  const keySizes: IPianoKeySizes = {
    step,
    gap: size.gap,
    dip,
    white,
    keyLength,
    blackLength: size.blackLength,
    blackWidth: size.blackWidth,
    blackRise,
  };
  const banks = groups.map(({ id, keys, below, cut }) => {
    const names: Record<string, string> = Object.fromEntries(
      keys.map((key) => [`key${key}`, `key${key}`]),
    );
    const bank: IObjectPart.IComponent = {
      at: [0, sill, body],
      part: AutoMovieArchetypeKeyBank.create({
        bedWidth: keyboard,
        bedDepth: keyLength,
        keyPart: pianoKeyPart(keySizes, cut),
        keys: keys.map((key, index) => ({
          key: `key${key}`,
          x: scaled<string>(below[index]! + (cut === null ? 0 : 0.5) - whites / 2, step),
        })),
      }),
      sites: names,
      controls: names,
    };
    return [id, bank] as const;
  });

  return declareObjectPart({
    kg,
    pieces: {
      back: board([scaled<string>(-1, side), 0, 0], [side, wall, back]),
      ...pair("Side", [side, half(width)], [0, wall], [0, body]),
      floor: board([scaled<string>(-1, side), 0, back], [side, panel, front]),
      lowerPanelFoot: board([scaled<string>(-1, side), 0, front], [side, slotFoot, body]),
      ...Object.fromEntries(stiles),
      lowerPanel: board([scaled<string>(-1, side), slotHead, front], [side, sill, body]),
      upperPanel: board([scaled<string>(-1, side), sill, front], [side, wall, body]),
      topLid: board([scaled<string>(-0.5, width), wall, 0], [half(width), height, body], {
        on: "topLid",
        bevel: EDGE * panel,
      }),
      ...pair("Cheek", [inner, half(width)], [0, crest], [body, size.depth]),
      keyBed: board(
        [scaled<string>(-1, inner), minus(bed, size.bedThickness), body],
        [inner, bed, size.depth],
      ),
      ...(build.keyBlocks
        ? pair("KeyBlock", [half(keyboard), inner], [bed, crest], [body, size.depth])
        : {}),
      fallboard: board(
        [scaled<string>(-0.5, keyboard), hinge, body],
        [half(keyboard), plus(hinge, keyLength), plus(body, fallboard)],
        { on: "lid", bevel: scaled<string>(EDGE, fallboard) },
      ),
      ...Object.fromEntries(
        pedals.flatMap(({ name, x, hinge: on }) => {
          const plateBack: Measure = minus(pedal.projection, half(pedal.depth));
          const y: Measure = minus(pedal.restHeight, half(pedal.thickness));
          const length: Measure = plus(plateBack, pedal.thickness);
          return [
            [
              `${name}PedalLever`,
              boxPiece([neck, pedal.thickness, length], {
                matter: "steel",
                on,
                at: [x, y, plus(body, minus(plateBack, half(length)))],
              }),
            ],
            [
              `${name}PedalPlate`,
              boxPiece([pedal.width, pedal.thickness, pedal.depth], {
                matter: "steel",
                on,
                at: [x, y, plus(body, pedal.projection)],
                bevel: scaled<string>(EDGE, pedal.thickness),
              }),
            ],
          ] as const;
        }),
      ),
    },
    components: Object.fromEntries(banks),
    moves: {
      lid: {
        type: "hinge",
        range: [0, build.fall],
        at: [0, hinge, body],
        turn: OBJECT_TURNS.Y_TO_POS_X,
      },
      topLid: {
        type: "hinge",
        range: [0, build.open],
        at: [0, height, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
      ...Object.fromEntries(
        pedals.map(({ hinge: name, x }) => [
          name,
          {
            type: "hinge",
            range: [0, pedal.travel],
            at: [x, pedal.restHeight, body],
            turn: OBJECT_TURNS.Y_TO_POS_X,
          } satisfies IObjectPart.IMove,
        ]),
      ),
    },
    sites: {
      keybed: {
        at: [0, keyHeight, keysMiddle],
        surface: { type: "rectangle", width: keyboard, depth: keyLength },
        matter: "plastic",
      },
      lidGrip: bodyGrip(
        [0, plus(hinge, keyLength), plus(body, half(fallboard))],
        "x+y",
        keyboard,
        half(fallboard),
        { matter: "wood", on: "lid" },
      ),
      topLidGrip: bodyGrip([0, minus(height, 0.5 * panel), body], "x+z", width, 0.5 * panel, {
        matter: "wood",
        on: "topLid",
      }),
      ...Object.fromEntries(
        pedals.map(({ name, x, hinge: on }) => [
          `${name}Pedal`,
          {
            at: [x, pedal.restHeight, plus(body, pedal.projection)],
            surface: { type: "rectangle", width: pedal.width, depth: pedal.depth },
            matter: "steel",
            on,
          } satisfies IObjectPart.ISite,
        ]),
      ),
    },
  });
}
