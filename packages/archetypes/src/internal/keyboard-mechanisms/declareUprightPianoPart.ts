import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeKeyField } from "../../templates/mechanisms/AutoMovieArchetypeKeyField";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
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
import { pianoPedals } from "./pianoPedals";

type Measure = IObjectPart.Measure;

/** Radius to which high detail works an edge, a share of the board's thickness. */
const EDGE: number = 0.15;

/**
 * An upright piano with its back on `Z = 0`, its keyboard toward `+Z` and the bass at `-X`.
 *
 * The case is hollow. Each key uses {@link AutoMovieArchetypeKeyField} with its own cut. The lower panel is made of the boards round the slots of the pedals' levers.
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
  const between: Measure = minus(width, scaled<string>(2, panel));
  const wall: Measure = minus(height, panel);
  const sill: Measure = minus(keyHeight, white);
  const bed: Measure = minus(sill, dip);
  const crest: Measure = plus(keyHeight, blackRise);
  const hinge: Measure = plus(crest, fallboard);
  const step: Measure = scaled<string>(quotient<never>(1, 7), size.octave);
  const { whites, offset, shapes, count } = listPianoKeys(build.keys, build.lowest);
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
    const bevel: Measure = scaled<string>(EDGE, panel);
    return {
      [`left${name}`]: board([x0, y0, z0], [x1, y1, z1], { bevel }),
      [`right${name}`]: board([minusX(x1), y0, z0], [minusX(x0), y1, z1], { bevel }),
    };
  };

  const side: Measure = half(between);
  const front: Measure = minus(body, panel);
  const slotFoot: Measure = minus(minus(pedal.restHeight, pedal.thickness), play);
  const slotHead: Measure = plus(pedal.restHeight, play);
  const neck: Measure = scaled<string>(build.neck, pedal.width);
  const slot: Measure = plus(half(neck), play);
  // The boards between the slots, from the bass side.
  const stile = (from: Measure, to: Measure) =>
    board([from, slotFoot, front], [to, slotHead, body]);
  const bass = scaled<string>(-1, side);
  const soft = scaled<string>(-1, pedal.right);
  const right = plus(pedal.right, slot);
  const left = minus(pedal.right, slot);
  const stiles: Record<string, IObjectPart.IPiece> = build.pedals === 1 ? {
    lowerPanelStile1: stile(bass, left),
    lowerPanelStile2: stile(right, side),
  } : build.pedals === 2 ? {
    lowerPanelStile1: stile(bass, minus(soft, slot)),
    lowerPanelStile2: stile(plus(soft, slot), left),
    lowerPanelStile3: stile(right, side),
  } : {
    lowerPanelStile1: stile(bass, minus(soft, slot)),
    lowerPanelStile2: stile(plus(soft, slot), scaled<string>(-1, slot)),
    lowerPanelStile3: stile(slot, left),
    lowerPanelStile4: stile(right, side),
  };

  const pedals = pianoPedals<IObjectPart.IGroupBody>(build.pedals, ({ name, side }) => {
    const x = scaled<string>(side, pedal.right);
    const on = `${name}PedalHinge`;
    const plateBack = minus(pedal.projection, half(pedal.depth));
    const y = minus(pedal.restHeight, half(pedal.thickness));
    const length = plus(plateBack, pedal.thickness);
    return {
      pieces: {
        [`${name}PedalLever`]: boxPiece([neck, pedal.thickness, length], {
          matter: "steel",
          on,
          at: [x, y, plus(body, minus(plateBack, half(length)))],
        }),
        [`${name}PedalPlate`]: boxPiece([pedal.width, pedal.thickness, pedal.depth], {
          matter: "steel",
          on,
          at: [x, y, plus(body, pedal.projection)],
          bevel: scaled<string>(EDGE, pedal.thickness),
        }),
      },
      moves: {
        [on]: {
          type: "hinge",
          range: [0, pedal.travel],
          at: [x, pedal.restHeight, body],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        },
      },
      sites: {
        [`${name}Pedal`]: {
          at: [x, pedal.restHeight, plus(body, pedal.projection)],
          surface: { type: "rectangle", width: pedal.width, depth: pedal.depth },
          matter: "steel",
          on,
        },
      },
    };
  });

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
  const banks = shapes.map(({ id, selection, cut }): IObjectPart.IGroup => {
    const names = { "key{key}": "key{key}" };
    const bank: IObjectPart.IComponent = {
      at: [0, sill, body],
      part: AutoMovieArchetypeKeyField.part({
        base: "bed",
        body: AutoMovieArchetypePart.frame(
          {
            base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
            "slot:key{key}": {
              frame: { xyz: [scaled<string>(offset, step), 0, 0], xyzw: [0, 0, 0, 1] },
              accepts: "support",
            },
          },
          {
            keybed: {
              frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
              surface: { type: "rectangle", width: keyboard, depth: keyLength },
            },
          },
        ),
        keys: {
          keys: {
            type: "pressed",
            part: pianoKeyPart(keySizes, cut),
            copies: [{
              key: "key{key}",
              site: "key{key}",
              at: AutoMovieArchetypePart.ref("bed", "slot:key{key}"),
            }],
          },
        },
        publish: {
          ports: { base: AutoMovieArchetypePart.ref("bed", "base") },
          sites: { keybed: AutoMovieArchetypePart.ref("bed", "keybed") },
        },
      }),
      sites: names,
      controls: names,
    };
    return { ...selection, atFirst: { components: { [id]: bank } } };
  });

  return declareObjectPart({
    groups: [
      { count, index: "key", first: 1, each: { groups: banks } },
      { ...pedals, atFirst: { pieces: stiles } },
    ],
    kg,
    pieces: {
      back: board([scaled<string>(-1, side), 0, 0], [side, wall, back]),
      ...pair("Side", [side, half(width)], [0, wall], [0, body]),
      floor: board([scaled<string>(-1, side), 0, back], [side, panel, front]),
      lowerPanelFoot: board([scaled<string>(-1, side), 0, front], [side, slotFoot, body]),
      lowerPanel: board([scaled<string>(-1, side), slotHead, front], [side, sill, body]),
      upperPanel: board([scaled<string>(-1, side), sill, front], [side, wall, body]),
      topLid: board([scaled<string>(-0.5, width), wall, 0], [half(width), height, body], {
        on: "topLid",
        bevel: scaled<string>(EDGE, panel),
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
    },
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
      topLidGrip: bodyGrip([0, minus(height, half(panel)), body], "x+z", width, half(panel), {
        matter: "wood",
        on: "topLid",
      }),
    },
  });
}
