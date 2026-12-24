import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { DJ_BUILD } from "./DJ_BUILD";
import { DJ_UNITS } from "./DJ_UNITS";

type Dimension = AutoMovieArchetypeDjDeck.Dimension;
type Size = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const UP = {
  out: { x: 0, y: 1, z: 0 },
  along: { x: 1, y: 0, z: 0 },
} as const;

const SIDES = [
  { side: "Left", sign: -1, spin: "leftPlatter" },
  { side: "Right", sign: 1, spin: "rightPlatter" },
] as const;

const BANDS = ["High", "Mid", "Low"] as const;

/**
 * A two-platter controller standing on its feet, its operator at `+Z`: the left
 * platter on the operator's left (`-X`), the mixer in the middle. The faders'
 * stems run in slots of the deck and the cue buttons go down into it.
 */
export function createDjDeckArchetype(
  params: AutoMovieArchetypeDjDeck.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDjDeck.Affordance, Dimension> {
  const { layout, deck, rim, fingers, cap: grip, ...paint } = {
    ...DJ_BUILD,
    ...params.build,
  };
  const [highest, , lowest] = layout.knobs;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const platterDiameter = quantity<Dimension>("platterDiameter");
  const platterHeight = quantity<Dimension>("platterHeight");
  const faderTravel = quantity<Dimension>("faderTravel");
  const knobDiameter = quantity<Dimension>("knobDiameter");
  const knobTravel = quantity<Dimension>("knobTravel");
  const buttonSize = quantity<Dimension>("buttonSize");
  const buttonTravel = quantity<Dimension>("buttonTravel");

  const foot = scaled(0.08, height);
  const deckThickness = scaled(deck, height);
  const deckBottom = scaled(1 - deck, height);
  const platterZ = scaled(layout.platter.z, depth);
  const mixerX = scaled(layout.mixer, width);
  const platterBottom = sum(height, scaled(0.12, platterHeight));
  const platterTop = sum(platterBottom, platterHeight);
  const knobBottom = sum(height, scaled(0.06, knobDiameter));
  const knobTop = sum(knobBottom, scaled(0.9, knobDiameter));
  const capBottom = sum(height, scaled(0.06, buttonSize));
  const capHeight = scaled(grip.height, buttonSize);
  const cueZ = difference(scaled(0.5, depth), buttonSize);
  const cueTop = sum(height, scaled(1.5, buttonTravel));

  const platters = SIDES.map(({ side, sign, spin }) => ({
    side,
    spin,
    x: scaled(layout.platter.x * sign, width),
  }));
  const knobs = SIDES.flatMap(({ side, sign }) =>
    BANDS.map((band, row) => ({
      id: `eq${band}${side}` as const,
      x: scaled(sign, mixerX),
      z: scaled(layout.knobs[row]!, depth),
    })),
  );
  const channelZ = scaled(layout.channel, depth);
  const faders = [
    {
      id: "channelFaderLeft",
      x: scaled(-1, mixerX),
      z: channelZ,
      sideways: false,
    },
    { id: "channelFaderRight", x: mixerX, z: channelZ, sideways: false },
    { id: "crossfader", x: 0, z: scaled(layout.crossfader, depth), sideways: true },
  ] as const;
  const cues = SIDES.map(({ side, sign }) => ({
    id: `cue${side}` as const,
    x: scaled(layout.platter.x * sign, width),
  }));
  /** Sizes across and along a fader's way, set to the model's X and Z. */
  const laid = (sideways: boolean, across: Size, along: Size) =>
    sideways ? { x: along, z: across } : { x: across, z: along };
  const slot = ({ x, z, sideways }: (typeof faders)[number]) => {
    const size = laid(
      sideways,
      scaled(0.25, buttonSize),
      sum(faderTravel, scaled(0.4, buttonSize)),
    );
    return roundedOutline<Dimension>(size.x, size.z, scaled(0.1, buttonSize), {
      x,
      y: z,
    });
  };
  const feet = ([-1, 1] as const).flatMap((x) =>
    ([-1, 1] as const).map((z) => ({
      id: `foot${x === 1 ? "Right" : "Left"}${z === 1 ? "Front" : "Back"}`,
      x: scaled(0.44 * x, width),
      z: scaled(0.4 * z, depth),
    })),
  );
  const turned = platters.flatMap(({ side }) => [
    `platter${side}`,
    `platterRim${side}`,
  ]);
  const caps = faders.map(({ id }) => `${id}Cap`);
  const twisted = knobs.map(({ id }) => `${id}Knob`);
  const pushed = cues.map(({ id }) => `${id}Cap`);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "djDeck",
    name: "dj deck",
    draw: authoredDraw<Dimension>("djDeck", DJ_UNITS, params, seed, [
      {
        terms: { width: 0.5 - layout.platter.x, platterDiameter: -rim / 2 },
        minimum: 0,
        reason: "The platters lie within the console's width.",
      },
      {
        terms: {
          depth: 0.5 - Math.abs(layout.platter.z),
          platterDiameter: -rim / 2,
        },
        minimum: 0,
        reason: "The platters fit the console's depth.",
      },
      {
        terms: { height: deck, buttonTravel: -1.2 },
        minimum: 0,
        reason: "A pressed button stays in the deck.",
      },
      {
        terms: { knobTravel: -1 },
        minimum: -170,
        reason: "A knob stops before it meets its other end.",
      },
      // @todo The relations move one joint at a time. A relation over several
      // joints at once replaces this row.
      {
        terms: {
          depth: Math.abs(layout.crossfader - layout.channel),
          faderTravel: -0.5,
          buttonSize: -(grip.length + 1) / 2,
        },
        minimum: 0,
        reason: "A channel fader's end leaves the crossfader its way.",
      },
    ]),
    stands: true,
    // Every control keeps clear of the others, the faders at either end too, and
    // fingers reach between two knobs.
    relations: [
      { type: "apart", things: turned, from: [...caps, ...twisted, ...pushed] },
      { type: "apart", things: caps, from: [...caps, ...twisted, ...pushed] },
      {
        type: "apart",
        things: twisted,
        from: twisted,
        distance: scaled(fingers, knobDiameter),
      },
    ],
    parts: [
      ...feet.map(({ id }) =>
        roundPart<Dimension>(id, scaled(0.02, width), foot, paint.footColor),
      ),
      bevelledBlock(
        "console",
        { x: width, y: difference(deckBottom, foot), z: depth },
        scaled(0.1, height),
        paint.consoleColor,
      ),
      extrudedPart(
        "deck",
        roundedOutline(
          scaled(0.98, width),
          scaled(0.96, depth),
          scaled(0.02, width),
        ),
        deckThickness,
        paint.deckColor,
        [
          ...faders.map(slot),
          ...cues.map(({ x }) =>
            roundedOutline<Dimension>(
              scaled(1.1, buttonSize),
              scaled(1.1, buttonSize),
              scaled(0.1, buttonSize),
              { x, y: cueZ },
            ),
          ),
        ],
      ),
      ...platters.flatMap(({ side }) => [
        roundPart<Dimension>(
          `spindle${side}`,
          scaled(0.1, platterDiameter),
          scaled(0.12, platterHeight),
          paint.spindleColor,
        ),
        roundPart<Dimension>(
          `platter${side}`,
          scaled(0.5, platterDiameter),
          platterHeight,
          paint.platterColor,
        ),
        roundPart<Dimension>(
          `platterRim${side}`,
          scaled(rim / 2, platterDiameter),
          scaled(0.6, platterHeight),
          paint.rimColor,
          scaled(0.5, platterDiameter),
        ),
        boxPart<Dimension>(
          `platterMark${side}`,
          scaled(0.02, platterDiameter),
          scaled(0.05, platterHeight),
          scaled(0.2, platterDiameter),
          paint.markColor,
        ),
      ]),
      ...knobs.flatMap(({ id }) => [
        roundPart<Dimension>(
          `${id}Shaft`,
          scaled(0.2, knobDiameter),
          scaled(0.06, knobDiameter),
          paint.spindleColor,
        ),
        {
          id: `${id}Knob`,
          shape: {
            type: "tube" as const,
            segments: 24,
            stations: [
              { y: 0, outer: scaled(0.5, knobDiameter) },
              {
                y: scaled(0.2, knobDiameter),
                outer: scaled(0.5, knobDiameter),
              },
              {
                y: scaled(0.9, knobDiameter),
                outer: scaled(0.42, knobDiameter),
              },
            ],
          },
          color: paint.knobColor,
        },
        boxPart<Dimension>(
          `${id}Mark`,
          scaled(0.08, knobDiameter),
          scaled(0.04, knobDiameter),
          scaled(0.3, knobDiameter),
          paint.markColor,
        ),
      ]),
      ...faders.flatMap(({ id, sideways }) => {
        const cap = laid(
          sideways,
          buttonSize,
          scaled(grip.length, buttonSize),
        );
        const stem = laid(
          sideways,
          scaled(0.15, buttonSize),
          scaled(0.3, buttonSize),
        );
        const mark = laid(sideways, buttonSize, scaled(0.08, buttonSize));
        return [
          boxPart<Dimension>(
            `${id}Stem`,
            stem.x,
            sum(scaled(0.06, buttonSize), scaled(0.5, deckThickness)),
            stem.z,
            paint.stemColor,
          ),
          bevelledBlock<Dimension>(
            `${id}Cap`,
            { x: cap.x, y: capHeight, z: cap.z },
            scaled(0.08, buttonSize),
            paint.faderColor,
          ),
          boxPart<Dimension>(
            `${id}Mark`,
            scaled(0.8, mark.x),
            scaled(0.02, buttonSize),
            scaled(0.8, mark.z),
            paint.faderMarkColor,
          ),
        ];
      }),
      ...cues.map(({ id }) =>
        bevelledBlock<Dimension>(
          `${id}Cap`,
          {
            x: buttonSize,
            y: sum(deckThickness, scaled(0.5, buttonTravel)),
            z: buttonSize,
          },
          scaled(0.4, buttonTravel),
          paint.cueColor,
        ),
      ),
    ],
    connections: [
      ...feet.map(({ id, x, z }) => placeAt<Dimension>(id, { x, z })),
      placeAt("console", { y: foot }, { y: "min" }),
      placeAt("deck", { y: height }, { z: "min" }, { x: 90 }),
      ...platters.flatMap(({ side, x }) => [
        placeAt<Dimension>(`spindle${side}`, { x, y: height, z: platterZ }),
        placeAt<Dimension>(`platter${side}`, {
          x,
          y: platterBottom,
          z: platterZ,
        }),
        placeAt<Dimension>(`platterRim${side}`, {
          x,
          y: platterBottom,
          z: platterZ,
        }),
        placeAt<Dimension>(
          `platterMark${side}`,
          {
            x,
            y: platterTop,
            z: sum(platterZ, scaled(-0.36, platterDiameter)),
          },
          { y: "min" },
        ),
      ]),
      ...knobs.flatMap(({ id, x, z }) => [
        placeAt<Dimension>(`${id}Shaft`, { x, y: height, z }),
        placeAt<Dimension>(`${id}Knob`, { x, y: knobBottom, z }),
        placeAt<Dimension>(
          `${id}Mark`,
          { x, y: knobTop, z: sum(z, scaled(-0.24, knobDiameter)) },
          { y: "min" },
        ),
      ]),
      ...faders.flatMap(({ id, x, z }) => [
        placeAt<Dimension>(`${id}Stem`, { x, y: capBottom, z }, { y: "max" }),
        placeAt<Dimension>(`${id}Cap`, { x, y: capBottom, z }, { y: "min" }),
        placeAt<Dimension>(
          `${id}Mark`,
          { x, y: sum(capBottom, capHeight), z },
          { y: "min" },
        ),
      ]),
      ...cues.map(({ id, x }) =>
        placeAt<Dimension>(`${id}Cap`, { x, y: cueTop, z: cueZ }, { y: "max" }),
      ),
    ],
    joints: [
      ...platters.map(({ side, spin }) => ({
        id: spin,
        kind: "crank" as const,
        at: {
          part: `platter${side}`,
          align: { y: "max" as const },
          facing: UP,
        },
        carries: [
          `platter${side}`,
          `platterRim${side}`,
          `platterMark${side}`,
        ],
        rides: null,
      })),
      ...knobs.map(({ id }) => ({
        id,
        kind: "knob" as const,
        at: { part: `${id}Knob`, align: { y: "max" as const }, facing: UP },
        travel: knobTravel,
        reverse: knobTravel,
        carries: [`${id}Knob`, `${id}Mark`],
        rides: null,
      })),
      ...faders.map(({ id, sideways }) => ({
        id,
        kind: "slider" as const,
        at: {
          part: `${id}Cap`,
          align: { y: "max" as const },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: sideways ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: -1 },
          },
        },
        travel: scaled(0.5, faderTravel),
        reverse: scaled(0.5, faderTravel),
        carries: [`${id}Stem`, `${id}Cap`, `${id}Mark`],
        rides: null,
      })),
      ...cues.map(({ id }) => ({
        id,
        kind: "button" as const,
        at: { part: `${id}Cap`, align: { y: "max" as const }, facing: UP },
        travel: buttonTravel,
        carries: [`${id}Cap`],
        rides: null,
      })),
    ],
    sites: touching([
      {
        id: "eqKnobs",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: knobTop, z: scaled((highest + lowest) / 2, depth) },
          facing: UP,
        },
        width: sum(scaled(2 * layout.mixer, width), knobDiameter),
        depth: sum(scaled(lowest - highest, depth), knobDiameter),
      },
      {
        id: "cueButtons",
        kind: "surface",
        direction: "normal",
        at: { part: null, offset: { y: cueTop, z: cueZ }, facing: UP },
        width: sum(scaled(2 * layout.platter.x, width), buttonSize),
        depth: buttonSize,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
