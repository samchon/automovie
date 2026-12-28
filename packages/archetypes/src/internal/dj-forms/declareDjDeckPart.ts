import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { roundedOutline } from "../device-parts/roundedOutline";
import { DJ_BUILD } from "../dj-deck/DJ_BUILD";
import { DJ_DRAWINGS } from "../dj-deck/DJ_DRAWINGS";
import { DJ_DRESS } from "../dj-deck/DJ_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * The housing, a shell with boards in it that is declared full, kg/m³. With this density the
 * reference console has its reference mass.
 */
const HOUSING = { matter: "plastic", kgPerM3: 279.5 } as const;

const MOULDED = { matter: "plastic" } as const;
const STEEL = { matter: "steel" } as const;

const SIDES = [
  { side: "Left", sign: -1, spin: "leftPlatter" },
  { side: "Right", sign: 1, spin: "rightPlatter" },
] as const;

const BANDS = ["High", "Mid", "Low"] as const;

/** The drawings of the housing, the caps and the buttons, by the names of their pieces. */
const DRAWN: readonly IDetailForm.Row[] = DJ_DRAWINGS.map(
  ({ part, form }) => [new RegExp(`^${part}$`), form] as const,
);

/**
 * A two-platter controller standing on its feet, its operator at `+Z`: the left platter on the
 * operator's left (`-X`), the mixer in the middle.
 *
 * The stems of the faders run in slots of the deck and the cue buttons go down into it. Each
 * platter, knob, fader and button moves on its own.
 */
export function declareDjDeckPart(
  params: AutoMovieArchetypeDjDeck.IPartParams,
  reference: typeof AutoMovieArchetypeDjDeck.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build: AutoMovieArchetypeDjDeck.IBuild = { ...DJ_BUILD, ...params.build };
  const { layout, cap: grip } = build;
  const { width, depth, height, platterDiameter, platterHeight, faderTravel } = size;
  const { knobDiameter, knobTravel, buttonSize, buttonTravel } = size;
  const knob = (share: number): Measure => times(share, knobDiameter);
  const button = (share: number): Measure => times(share, buttonSize);
  const wide = (share: number): Measure => times(share, width);
  const long = (share: number): Measure => times(share, depth);
  const over = (rise: Measure): Measure => plus(height, rise);

  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  /** An upright round body over a place of the console. */
  const round = (
    radius: Measure,
    [x, z]: Place,
    from: Measure,
    rise: Measure,
    more: Omit<Parameters<typeof rodPiece>[2], "at" | "turn">,
  ): IObjectPart.IPiece =>
    rodPiece(radius, rise, { ...more, at: [x, plus(from, times(0.5, rise)), z] });
  /** A level box over a place of the console. */
  const block = (
    [across, along]: Place,
    [x, z]: Place,
    from: Measure,
    rise: Measure,
    more: Omit<Parameters<typeof boxPiece>[1], "at" | "turn">,
  ): IObjectPart.IPiece =>
    boxPiece([across, rise, along], { ...more, at: [x, plus(from, times(0.5, rise)), z] });

  const foot: Measure = times(build.footHeight, height);
  const thick: Measure = times(build.deck, height);
  const bottom: Measure = less(height, thick);
  for (const [name, x, z] of [
    ["footLeftBack", -1, -1],
    ["footLeftFront", -1, 1],
    ["footRightBack", 1, -1],
    ["footRightFront", 1, 1],
  ] as const)
    pieces[name] = round(
      wide(build.footRadius),
      [wide(build.footPlace[0] * x), long(build.footPlace[1] * z)],
      0,
      foot,
      { matter: "rubber" },
    );
  pieces["console"] = block([width, depth], [0, 0], foot, less(bottom, foot), HOUSING);

  // The platters turn on spindles, each with a rim round it and a mark that shows its turn.
  for (const { side, sign, spin } of SIDES) {
    const at: Place = [wide(layout.platter.x * sign), long(layout.platter.z)];
    const from: Measure = over(times(build.spindleHeight, platterHeight));
    const top: Measure = plus(from, platterHeight);
    const across = (share: number): Measure => times(share, platterDiameter);
    const [marked, high, stretched] = build.platterMark;
    pieces[`spindle${side}`] = round(
      across(build.spindleRadius),
      at,
      height,
      times(build.spindleHeight, platterHeight),
      STEEL,
    );
    pieces[`platter${side}`] = round(across(0.5), at, from, platterHeight, { ...MOULDED, on: spin });
    pieces[`platterRim${side}`] = round(
      across(build.rim / 2),
      at,
      from,
      times(build.rimHeight, platterHeight),
      { ...MOULDED, bore: across(0.5), on: spin },
    );
    pieces[`platterMark${side}`] = block(
      [across(marked), across(stretched)],
      [at[0], less(at[1], across(build.platterMarkBehind))],
      top,
      times(high, platterHeight),
      { ...MOULDED, drawn: true, on: spin },
    );
    moves[spin] = { type: "hinge", range: "endless", at: [at[0], top, at[1]] };
    sites[spin] = {
      at: [at[0], top, at[1]],
      surface: { type: "round", radius: across(0.5) },
      matter: "plastic",
      on: spin,
    };
  }

  // The lug under a knob comes to the fixed stop behind it at both ends of its turn.
  const knobFoot: Measure = over(knob(build.knobGap));
  const knobTop: Measure = plus(knobFoot, knob(build.knobHeight));
  const stop: Place = [knob(build.knobMark[0]), knob(0.12)];
  const stopHeight: Measure = knob(0.8 * build.knobGap);
  for (const { side, sign } of SIDES)
    for (const [row, band] of BANDS.entries()) {
      const id = `eq${band}${side}`;
      const [x, z]: Place = [wide(layout.mixer * sign), long(layout.knobs[row]!)];
      pieces[`${id}Shaft`] = round(knob(build.knobShaft), [x, z], height, knob(build.knobGap), STEEL);
      pieces[`${id}Knob`] = turnedPiece(
        [
          { y: 0, radius: knob(0.5) },
          { y: knob(build.knobSkirt), radius: knob(0.5) },
          { y: knob(build.knobHeight), radius: knob(build.knobTop) },
        ],
        { ...MOULDED, at: [x, knobFoot, z], on: id },
      );
      pieces[`${id}Mark`] = block(
        [knob(build.knobMark[0]), knob(build.knobMark[2])],
        [x, less(z, knob(build.knobMarkBehind))],
        knobTop,
        knob(build.knobMark[1]),
        { ...MOULDED, drawn: true, on: id },
      );
      pieces[`${id}Stop`] = block(stop, [x, plus(z, knob(0.35))], height, stopHeight, STEEL);
      pieces[`${id}Lug`] = block(
        stop,
        [x, less(z, knob(0.35))],
        less(knobFoot, stopHeight),
        stopHeight,
        { ...MOULDED, on: id },
      );
      moves[id] = {
        type: "hinge",
        range: [times(-1, knobTravel), knobTravel],
        at: [x, knobTop, z],
      };
      sites[id] = {
        at: [x, knobTop, z],
        surface: { type: "round", radius: knob(build.knobTop) },
        matter: "plastic",
        on: id,
      };
    }

  // A fader runs half its way to either side of its middle.
  const capFoot: Measure = over(button(build.capGap));
  const capHeight: Measure = button(grip.height);
  const half: Measure = times(0.5, faderTravel);
  const openings: ReturnType<typeof roundedOutline<string>>[] = [];
  for (const { id, at, sideways } of [
    ...SIDES.map(({ side, sign }) => ({
      id: `channelFader${side}`,
      at: [wide(layout.mixer * sign), long(layout.channel)] as Place,
      sideways: false,
    })),
    { id: "crossfader", at: [0, long(layout.crossfader)] as Place, sideways: true },
  ]) {
    /** Sizes across and along the way, laid to the console's X and Z. */
    const laid = (across: Measure, along: Measure): Place =>
      sideways ? [along, across] : [across, along];
    const top: Measure = plus(capFoot, capHeight);
    const stemHeight: Measure = plus(button(build.capGap), times(0.5, thick));
    const cap: Place = laid(buttonSize, button(grip.length));
    openings.push(
      roundedOutline<string>(
        ...laid(button(build.slot[0]), plus(faderTravel, button(build.slot[1]))),
        button(build.slotCorner),
        { x: at[0], y: at[1] },
      ),
    );
    pieces[`${id}Stem`] = block(
      laid(button(build.stem[0]), button(build.stem[1])),
      at,
      less(capFoot, stemHeight),
      stemHeight,
      { ...STEEL, on: id },
    );
    pieces[`${id}Cap`] = block(cap, at, capFoot, capHeight, { ...MOULDED, on: id });
    pieces[`${id}Mark`] = block(
      laid(button(build.faderMark[0]), button(build.faderMark[2])),
      at,
      top,
      button(build.faderMark[1]),
      { ...MOULDED, drawn: true, on: id },
    );
    moves[id] = {
      type: "slide",
      range: [times(-1, half), half],
      at: [at[0], top, at[1]],
      // A channel opens away from the operator, and the crossfader goes to the right one.
      turn: sideways ? OBJECT_TURNS.Y_TO_POS_X : OBJECT_TURNS.Y_TO_NEG_Z,
    };
    sites[id] = {
      at: [at[0], top, at[1]],
      surface: { type: "rectangle", width: cap[0], depth: cap[1] },
      matter: "plastic",
      on: id,
    };
  }

  // A cue button stands in an opening of the deck, whose room below takes its way.
  const cueZ: Measure = less(times(0.5, depth), buttonSize);
  const cueTop: Measure = over(times(build.cueRise, buttonTravel));
  const cueFoot: Measure = plus(bottom, buttonTravel);
  for (const { side, sign } of SIDES) {
    const id = `cue${side}`;
    const x: Measure = wide(layout.platter.x * sign);
    openings.push(
      roundedOutline<string>(
        button(build.cueOpening),
        button(build.cueOpening),
        button(build.slotCorner),
        { x, y: cueZ },
      ),
    );
    pieces[`${id}Cap`] = block([buttonSize, buttonSize], [x, cueZ], cueFoot, less(cueTop, cueFoot), {
      ...MOULDED,
      on: id,
    });
    moves[id] = {
      type: "slide",
      range: [0, buttonTravel],
      at: [x, cueTop, cueZ],
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
    };
    sites[id] = {
      at: [x, cueTop, cueZ],
      surface: { type: "rectangle", width: buttonSize, depth: buttonSize },
      matter: "plastic",
      on: id,
    };
  }
  pieces["deck"] = {
    ...MOULDED,
    at: [0, less(height, times(0.5, thick)), 0],
    turn: OBJECT_TURNS.Y_TO_POS_Z,
    shape: {
      type: "extrusion",
      outer: roundedOutline<string>(
        wide(build.plate[0]),
        long(build.plate[1]),
        wide(build.plateCorner),
      ),
      depth: thick,
      holes: openings,
    },
    // The few openings weigh next to nothing.
    volume: times(thick, times(wide(build.plate[0]), long(build.plate[1]))),
  };

  const [highest, , lowest] = layout.knobs;
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, [...DRAWN, ...DJ_DRESS]),
    moves,
    rig: {
      // What turns about an upright axis and what slides across turn over in the mirror.
      symmetries: sidesAlike(
        [
          ["leftPlatter", "rightPlatter"],
          ["channelFaderLeft", "channelFaderRight"],
          ["cueLeft", "cueRight"],
          ...BANDS.map((band) => [`eq${band}Left`, `eq${band}Right`] as const),
        ],
        "x",
        [
          ...SIDES.map(({ spin }) => ({ of: spin })),
          ...SIDES.flatMap(({ side }) => BANDS.map((band) => ({ of: `eq${band}${side}` }))),
          { of: "crossfader" },
        ],
      ),
    },
    sites: {
      ...sites,
      eqKnobs: {
        at: [0, knobTop, long((highest + lowest) / 2)],
        surface: {
          type: "rectangle",
          width: plus(wide(2 * layout.mixer), knobDiameter),
          depth: plus(long(lowest - highest), knobDiameter),
        },
        matter: "plastic",
      },
      cueButtons: {
        at: [0, cueTop, cueZ],
        surface: {
          type: "rectangle",
          width: plus(wide(2 * layout.platter.x), buttonSize),
          depth: buttonSize,
        },
        matter: "plastic",
      },
    },
  });
}

/** A place or a size on the level of the deck. */
type Place = readonly [x: Measure, z: Measure];
