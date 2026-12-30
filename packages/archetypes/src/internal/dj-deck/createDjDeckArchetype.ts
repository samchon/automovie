import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { roundedOutline } from "../device-parts/roundedOutline";
import { DJ_BUILD } from "./DJ_BUILD";
import { DJ_COLORS } from "./DJ_COLORS";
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
  const form: AutoMovieArchetypeDjDeck.IBuild = {
    ...DJ_BUILD,
    ...params.build,
  };
  const { layout, deck, rim, fingers, cap: grip } = form;
  const colors = { ...DJ_COLORS, ...params.colors };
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

  const foot = scaled(form.footHeight, height);
  const deckThickness = scaled(deck, height);
  const deckBottom = difference(height, deckThickness);
  const platterX = scaled(layout.platter.x, width);
  const platterZ = scaled(layout.platter.z, depth);
  const mixerX = scaled(layout.mixer, width);
  const platterBottom = sum(height, scaled(form.spindleHeight, platterHeight));
  const platterTop = sum(platterBottom, platterHeight);
  const knobBottom = sum(height, scaled(form.knobGap, knobDiameter));
  const knobTop = sum(knobBottom, scaled(form.knobHeight, knobDiameter));
  const capBottom = sum(height, scaled(form.capGap, buttonSize));
  const capHeight = scaled(grip.height, buttonSize);
  const cueZ = difference(scaled(0.5, depth), buttonSize);
  const cueTop = sum(height, scaled(form.cueRise, buttonTravel));
  const cueBevel = scaled(form.cueBevel, buttonTravel);
  const cueFoot = difference(buttonSize, scaled(2, cueBevel));
  const stopHeight = scaled(0.8, scaled(form.knobGap, knobDiameter));
  const stopDepth = scaled(0.12, knobDiameter);
  const stopRadius = scaled(0.35, knobDiameter);

  const platters = SIDES.map(({ side, sign, spin }) => ({
    side,
    spin,
    x: scaled(sign, platterX),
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
    {
      id: "crossfader",
      x: 0,
      z: scaled(layout.crossfader, depth),
      sideways: true,
    },
  ] as const;
  const cues = SIDES.map(({ side, sign }) => ({
    id: `cue${side}` as const,
    x: scaled(sign, platterX),
  }));
  /** Sizes across and along a fader's way, set to the model's X and Z. */
  const laid = (sideways: boolean, across: Size, along: Size) =>
    sideways ? { x: along, z: across } : { x: across, z: along };
  const slot = ({ x, z, sideways }: (typeof faders)[number]) => {
    const size = laid(
      sideways,
      scaled(form.slot[0], buttonSize),
      sum(faderTravel, scaled(form.slot[1], buttonSize)),
    );
    return roundedOutline<Dimension>(
      size.x,
      size.z,
      scaled(form.slotCorner, buttonSize),
      {
        x,
        y: z,
      },
    );
  };
  const feet = ([-1, 1] as const).flatMap((x) =>
    ([-1, 1] as const).map((z) => ({
      id: `foot${x === 1 ? "Right" : "Left"}${z === 1 ? "Front" : "Back"}`,
      x: scaled(scaled<never>(x, form.footPlace[0]), width),
      z: scaled(scaled<never>(z, form.footPlace[1]), depth),
    })),
  );
  const turned = platters.flatMap(({ side }) => [
    `platter${side}`,
    `platterRim${side}`,
  ]);
  const caps = faders.map(({ id }) => `${id}Cap`);
  const twisted = knobs.map(({ id }) => `${id}Knob`);
  const pushed = cues.map(({ id }) => `${id}Cap`);
  const draw = authoredDraw<Dimension>("djDeck", DJ_UNITS, params, seed, [
    {
      terms: { width: difference<never>(0.5, layout.platter.x), platterDiameter: scaled<never>(-0.5, rim) },
      minimum: 0,
      reason: "The platters lie within the console's width.",
    },
    {
      terms: {
        depth: difference<never>(0.5, larger(layout.platter.z, scaled<never>(-1, layout.platter.z))),
        platterDiameter: scaled<never>(-0.5, rim),
      },
      minimum: 0,
      reason: "The platters fit the console's depth.",
    },
  ]);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "djDeck",
    name: "dj deck",
    draw: {
      ...draw,
      limits: {
        ...draw.limits,
        knobTravel: {
          ...draw.limits!.knobTravel!,
          maximum: 180,
        },
      },
    },
    stands: true,
    // Every control keeps clear of the others, the faders at either end too,
    // fingers reach between two knobs, each cue button stays in the deck plate
    // at rest and pressed, and each knob's lug stops before its fixed stop.
    relations: [
      { type: "apart", things: turned, from: [...caps, ...twisted, ...pushed] },
      { type: "apart", things: caps, from: [...caps, ...twisted, ...pushed] },
      {
        type: "apart",
        things: twisted,
        from: twisted,
        distance: scaled(fingers, knobDiameter),
      },
      {
        type: "clear",
        things: ["channelFaderLeftCap", "channelFaderRightCap"],
        normal: { x: 0, y: 0, z: -1 },
        offset: difference(
          scaled(0.5, buttonSize),
          scaled(layout.crossfader, depth),
        ),
      },
      {
        type: "inside",
        things: cues.map(({ id }) => ({
          part: `${id}Plunger`,
          end: "y-min" as const,
        })),
        of: "deck",
      },
      ...knobs.map(({ id }) => ({
        type: "apart" as const,
        things: [`${id}Lug`],
        from: [`${id}Stop`],
      })),
    ],
    parts: [
      ...feet.map(({ id }) =>
        roundPart<Dimension>(id, scaled(form.footRadius, width), foot, colors.foot),
      ),
      bevelledBlock(
        "console",
        { x: width, y: difference(deckBottom, foot), z: depth },
        scaled(form.consoleBevel, height),
        colors.console,
      ),
      extrudedPart(
        "deck",
        roundedOutline(
          scaled(form.plate[0], width),
          scaled(form.plate[1], depth),
          scaled(form.plateCorner, width),
        ),
        deckThickness,
        colors.deck,
        [
          ...faders.map(slot),
          ...cues.map(({ x }) =>
            roundedOutline<Dimension>(
              scaled(form.cueOpening, buttonSize),
              scaled(form.cueOpening, buttonSize),
              scaled(form.slotCorner, buttonSize),
              { x, y: cueZ },
            ),
          ),
        ],
      ),
      ...platters.flatMap(({ side }) => [
        roundPart<Dimension>(
          `spindle${side}`,
          scaled(form.spindleRadius, platterDiameter),
          scaled(form.spindleHeight, platterHeight),
          colors.spindle,
        ),
        roundPart<Dimension>(
          `platter${side}`,
          scaled(0.5, platterDiameter),
          platterHeight,
          colors.platter,
        ),
        roundPart<Dimension>(
          `platterRim${side}`,
          scaled(scaled<never>(0.5, rim), platterDiameter),
          scaled(form.rimHeight, platterHeight),
          colors.rim,
          scaled(0.5, platterDiameter),
        ),
        boxPart<Dimension>(
          `platterMark${side}`,
          scaled(form.platterMark[0], platterDiameter),
          scaled(form.platterMark[1], platterHeight),
          scaled(form.platterMark[2], platterDiameter),
          colors.mark,
        ),
      ]),
      ...knobs.flatMap(({ id }) => [
        roundPart<Dimension>(
          `${id}Shaft`,
          scaled(form.knobShaft, knobDiameter),
          scaled(form.knobGap, knobDiameter),
          colors.spindle,
        ),
        {
          id: `${id}Knob`,
          shape: {
            type: "tube" as const,
            stations: [
              { y: 0, outer: scaled(0.5, knobDiameter) },
              {
                y: scaled(form.knobSkirt, knobDiameter),
                outer: scaled(0.5, knobDiameter),
              },
              {
                y: scaled(form.knobHeight, knobDiameter),
                outer: scaled(form.knobTop, knobDiameter),
              },
            ],
          },
          color: colors.knob,
        },
        boxPart<Dimension>(
          `${id}Mark`,
          scaled(form.knobMark[0], knobDiameter),
          scaled(form.knobMark[1], knobDiameter),
          scaled(form.knobMark[2], knobDiameter),
          colors.mark,
        ),
        boxPart<Dimension>(
          `${id}Stop`,
          scaled(form.knobMark[0], knobDiameter),
          stopHeight,
          stopDepth,
          colors.spindle,
        ),
        boxPart<Dimension>(
          `${id}Lug`,
          scaled(form.knobMark[0], knobDiameter),
          stopHeight,
          stopDepth,
          colors.knob,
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
          scaled(form.stem[0], buttonSize),
          scaled(form.stem[1], buttonSize),
        );
        const mark = laid(
          sideways,
          scaled(form.faderMark[0], buttonSize),
          scaled(form.faderMark[2], buttonSize),
        );
        return [
          boxPart<Dimension>(
            `${id}Stem`,
            stem.x,
            sum(scaled(form.capGap, buttonSize), scaled(0.5, deckThickness)),
            stem.z,
            colors.stem,
          ),
          bevelledBlock<Dimension>(
            `${id}Cap`,
            { x: cap.x, y: capHeight, z: cap.z },
            scaled(form.capBevel, buttonSize),
            colors.fader,
          ),
          boxPart<Dimension>(
            `${id}Mark`,
            mark.x,
            scaled(form.faderMark[1], buttonSize),
            mark.z,
            colors.faderMark,
          ),
        ];
      }),
      ...cues.flatMap(({ id }) => [
        bevelledBlock<Dimension>(
          `${id}Cap`,
          {
            x: buttonSize,
            y: sum(deckThickness, scaled(difference<never>(form.cueRise, 1), buttonTravel)),
            z: buttonSize,
          },
          cueBevel,
          colors.cue,
        ),
        boxPart<Dimension>(
          `${id}Plunger`,
          cueFoot,
          cueBevel,
          cueFoot,
          colors.cue,
        ),
      ]),
    ],
    fits: cues.map(({ id }) => ({
      parts: [`${id}Cap`, `${id}Plunger`],
      depth: cueBevel,
    })),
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
            z: difference(platterZ, scaled(form.platterMarkBehind, platterDiameter)),
          },
          { y: "min" },
        ),
      ]),
      ...knobs.flatMap(({ id, x, z }) => [
        placeAt<Dimension>(`${id}Shaft`, { x, y: height, z }),
        placeAt<Dimension>(`${id}Knob`, { x, y: knobBottom, z }),
        placeAt<Dimension>(
          `${id}Mark`,
          { x, y: knobTop, z: difference(z, scaled(form.knobMarkBehind, knobDiameter)) },
          { y: "min" },
        ),
        placeAt<Dimension>(
          `${id}Stop`,
          { x, y: height, z: sum(z, stopRadius) },
          { y: "min" },
        ),
        placeAt<Dimension>(
          `${id}Lug`,
          { x, y: knobBottom, z: difference(z, stopRadius) },
          { y: "max" },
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
      ...cues.flatMap(({ id, x }) => [
        placeAt<Dimension>(`${id}Cap`, { x, y: cueTop, z: cueZ }, { y: "max" }),
        placeAt<Dimension>(
          `${id}Plunger`,
          { x, y: sum(deckBottom, buttonTravel), z: cueZ },
          { y: "min" },
        ),
      ]),
    ],
    joints: [
      ...platters.map(({ side, spin }) => ({
        id: spin,
        kind: "hinge" as const,
        endless: true as const,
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
        kind: "hinge" as const,
        label: "knob",
        at: { part: `${id}Knob`, align: { y: "max" as const }, facing: UP },
        travel: knobTravel,
        reverse: knobTravel,
        carries: [`${id}Knob`, `${id}Mark`, `${id}Lug`],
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
        kind: "slider" as const,
        axis: PRESSED,
        label: "button",
        at: { part: `${id}Cap`, align: { y: "max" as const }, facing: UP },
        travel: buttonTravel,
        carries: [`${id}Cap`, `${id}Plunger`],
        rides: null,
      })),
    ],
    sites: touching([
      {
        id: "eqKnobs",
        at: {
          part: null,
          offset: { y: knobTop, z: scaled(scaled<never>(0.5, sum<never>(highest, lowest)), depth) },
          facing: UP,
        },
        width: sum(scaled(2, mixerX), knobDiameter),
        depth: sum(scaled(difference<never>(lowest, highest), depth), knobDiameter),
      },
      {
        id: "cueButtons",
        at: { part: null, offset: { y: cueTop, z: cueZ }, facing: UP },
        width: sum(scaled(2, platterX), buttonSize),
        depth: buttonSize,
      },
    ]),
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
          ...knobs.map(({ id }) => ({ of: id })),
          { of: "crossfader" },
        ],
      ),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
