import { RADIO_MODELS } from "../handheld-electronics/RADIO_MODELS";
import { RADIO_BUILD } from "../handheld-electronics/RADIO_BUILD";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRadio } from "../../../../templates/props/AutoMovieArchetypeRadio";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { deviceCase } from "./deviceCase";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

/**
 * Density of a radio's case with the battery and boards in it, kg/m³. With it the radio of
 * the 1400 mAh battery weighs what its maker states beside its knobs and antenna.
 */
const HOUSING: number = 1180;

/** How far a drawn mark stands off its surface, so that it shows, metres. */
const RELIEF: number = 0.00005;

/**
 * An upright two-way radio: the talk key stands out of the `-X` edge by its stroke, and the
 * antenna and two knobs stand on top. The slots of the grille are drawn on the front.
 */
export function declareRadioPart(
  params: AutoMovieArchetypeRadio.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeRadio.MODELS = RADIO_MODELS;
  const build: AutoMovieArchetypeRadio.IBuild = { ...RADIO_BUILD, ...params.build };
  const { size, kg, sizing } = deviceCase("radio", params.model ?? "nimh1400", models, params);
  const { width, height, thickness } = size;
  const { antenna, grille, pointer, talk } = build;
  const face: Measure = scaled<string>(0.5, thickness);
  const middle: Measure = scaled<string>(0.5, height);
  const side: Measure = scaled<string>(-0.5, width);
  const stroke: Measure = scaled<string>(talk.travel, thickness);
  const [talkLength, talkBreadth] = [
    scaled<string>(talk.length, height),
    scaled<string>(talk.breadth, thickness),
  ] as const;
  const talkY: Measure = scaled<string>(talk.at, height);
  const talkFace: IObjectPart.Point = [difference<string>(side, stroke), talkY, 0];
  const knobs = (["volume", "channel"] as const).map((name) => {
    const { x, diameter, height: tall, travel } = build[name];
    return {
      name,
      travel,
      x: scaled<string>(x, width),
      top: scaled<string>(sum<never>(1, tall), height),
      tall: scaled<string>(tall, height),
      diameter: scaled<string>(diameter, width),
    };
  });
  const offset = difference<string>({ dimension: "{slot.previous}" }, scaled<never>(0.5, difference<never>(grille.slots, 1)));
  const device = declareObjectPart({
    kg,
    groups: [{
      count: { name: "slots", value: grille.slots, least: 0, reason: "The grille shows whole slots." },
      index: "slot", first: 1,
      each: {
        pieces: {
          "slot{slot}": boxPiece([scaled<string>(grille.width, width), scaled<string>(grille.slot, height), RELIEF], {
            matter: "fabric",
            drawn: true,
            at: [
              0,
              scaled<string>(sum<string>(grille.y, scaled<string>(offset, grille.pitch)), height),
              sum<string>(face, scaled<never>(0.5, RELIEF)),
            ],
          }),
        },
      },
    }],
    pieces: {
      case: boxPiece([width, height, thickness], {
        matter: "plastic",
        kgPerM3: HOUSING,
        at: [0, middle, 0],
        slab: {
          along: "z",
          corner: scaled<string>(build.corner, width),
          round: scaled<string>(scaled<never>(0.5, build.corner), width),
        },
      }),
      antenna: rodPiece(scaled<string>(scaled<never>(0.5, antenna.diameter), width), scaled<string>(antenna.length, height), {
        matter: "rubber",
        at: [scaled<string>(antenna.x, width), scaled<string>(sum<never>(1, scaled<never>(0.5, antenna.length)), height), 0],
      }),
      talkKey: boxPiece([stroke, talkLength, talkBreadth], {
        matter: "rubber",
        on: "talk",
        at: [difference<string>(side, scaled<string>(0.5, stroke)), talkY, 0],
      }),
      ...Object.fromEntries(
        knobs.flatMap(({ name, x, top, tall, diameter }) => [
          [
            `${name}Knob`,
            rodPiece(scaled<string>(0.5, diameter), tall, {
              matter: "plastic",
              on: name,
              at: [x, difference<string>(top, scaled<string>(0.5, tall)), 0],
            }),
          ],
          [
            // A line from the middle to the rim shows how far the knob is turned.
            `${name}Pointer`,
            boxPiece([scaled<string>(pointer.width, diameter), RELIEF, scaled<string>(pointer.length, diameter)], {
              matter: "plastic",
              drawn: true,
              on: name,
              at: [x, sum<string>(top, scaled<never>(0.5, RELIEF)), scaled<string>(scaled<never>(-1, pointer.y), diameter)],
            }),
          ],
        ]),
      ),
    },
    moves: {
      talk: {
        type: "slide",
        range: [0, stroke],
        at: talkFace,
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
      ...Object.fromEntries(
        knobs.map(({ name, x, top, travel }) => [
          name,
          { type: "hinge", range: [0, travel], at: [x, top, 0] } satisfies IObjectPart.IMove,
        ]),
      ),
    },
    sites: {
      grip: bodyGrip([0, middle, 0], "y-z", height, face, { matter: "plastic" }),
      speaker: {
        at: [0, middle, face],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width, depth: height },
        matter: "plastic",
      },
      talkPush: {
        at: talkFace,
        turn: BAR_LAYS["y-x"].site,
        surface: { type: "rectangle", width: talkLength, depth: talkBreadth },
        matter: "rubber",
        on: "talk",
      },
      ...Object.fromEntries(
        knobs.map(({ name, x, top, diameter }) => [
          `${name}Grip`,
          {
            at: [x, top, 0],
            surface: { type: "round", radius: scaled<string>(0.5, diameter) },
            matter: "plastic",
            on: name,
          } satisfies IObjectPart.ISite,
        ]),
      ),
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(device, sizing) },
    joins: {},
    ...forwarded("drawn", device),
  });
}
