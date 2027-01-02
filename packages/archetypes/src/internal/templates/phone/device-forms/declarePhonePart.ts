import { PHONE_MODELS } from "../handheld-electronics/PHONE_MODELS";
import { PHONE_BUILD } from "../handheld-electronics/PHONE_BUILD";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePhone } from "../../../../templates/props/AutoMovieArchetypePhone";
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
import { tilted } from "../object-parts/tilted";

type Measure = IObjectPart.Measure;

/** Estimated density of a phone's frame with the battery and boards in it, kg/m³. */
const HOUSING: number = 1900;

/** How far the drawn marks stand over the glass, so that they show, metres. */
const RELIEF: number = 0.00005;

/** Radius of a plate's rims, a share of its thickness. */
const RIM: number = 0.3;

/** An upright phone: a frame between two plates of glass, with the wake key at `+X`. */
export function declarePhonePart(
  params: AutoMovieArchetypePhone.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypePhone.MODELS = PHONE_MODELS;
  const build: AutoMovieArchetypePhone.IBuild = { ...PHONE_BUILD, ...params.build };
  const { size, kg, sizing } = deviceCase("phone", params.model ?? "iphone16", models, params);
  const { width, height, thickness } = size;
  const { display, earpiece, lens, microphone, sideButton, selfie, hold } = build;
  const face: Measure = scaled<string>(0.5, thickness);
  const plate: Measure = scaled<string>(build.glass, thickness);
  const middle: Measure = scaled<string>(0.5, height);
  const side: Measure = scaled<string>(0.5, width);
  const corner: Measure = scaled<string>(build.corner, width);
  const stroke: Measure = scaled<string>(sideButton.travel, thickness);
  const keyStemDepth: Measure = scaled<string>(sideButton.depth, thickness);
  const keyLength: Measure = scaled<string>(sideButton.length, height);
  const keyBreadth: Measure = scaled<string>(sideButton.breadth, thickness);
  const keyAtY: Measure = scaled<string>(sideButton.at, height);
  const keyRoom: Measure = scaled<string>(sideButton.room, stroke);
  const slab = (
    z: Measure,
    depth: Measure,
    more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
  ): IObjectPart.IPiece =>
    boxPiece([width, height, depth], {
      ...more,
      at: [0, middle, z],
      slab: { along: "z", corner, round: scaled<string>(RIM, plate) },
    });
  const front: Measure = difference<string>(face, scaled<string>(0.5, plate));
  const lensAt: IObjectPart.Point = [
    scaled<string>(lens.x ?? 0, width),
    scaled<string>(lens.y, height),
    scaled<string>(-1, face),
  ];
  const receiver: IObjectPart.Point = [0, scaled<string>(earpiece.y, height), face];
  const device = declareObjectPart({
    kg,
    pieces: {
      frame: slab(0, scaled<string>(difference<never>(1, scaled<never>(2, build.glass)), thickness), {
        matter: "aluminium",
        kgPerM3: HOUSING,
      }),
      glass: slab(front, plate, { matter: "glass" }),
      back: slab(scaled<string>(-1, front), plate, { matter: "glass" }),
      display: boxPiece(
        [scaled<string>(display.width, width), scaled<string>(display.height, height), RELIEF],
        {
          matter: "glass",
          drawn: true,
          at: [0, middle, sum<string>(face, scaled<never>(0.5, RELIEF))],
          slab: {
            along: "z",
            corner: scaled<string>(display.width, corner),
            round: scaled<string>(RIM, RELIEF),
          },
        },
      ),
      receiver: boxPiece(
        [scaled<string>(earpiece.width, width), scaled<string>(earpiece.height, height), RELIEF],
        {
          matter: "plastic",
          drawn: true,
          at: [0, receiver[1], sum<string>(face, scaled<never>(1.5, RELIEF))],
          slab: {
            along: "z",
            corner: scaled<string>(earpiece.corner, scaled<string>(earpiece.height, height)),
            round: scaled<string>(RIM, RELIEF),
          },
        },
      ),
      microphoneSlot: boxPiece(
        [scaled<string>(microphone.width, width), RELIEF, scaled<string>(microphone.depth, thickness)],
        {
          matter: "plastic",
          drawn: true,
          at: [0, scaled<never>(0.5, RELIEF), 0],
          slab: {
            along: "y",
            corner: scaled<string>(microphone.corner, scaled<string>(microphone.depth, thickness)),
            round: scaled<string>(RIM, RELIEF),
          },
        },
      ),
      lensGlass: rodPiece(scaled<string>(scaled<never>(scaled<never>(0.5, lens.diameter), lens.glass), width), RELIEF, {
        matter: "glass",
        drawn: true,
        at: [lensAt[0], lensAt[1], sum<string>(lensAt[2], scaled<never>(-0.5, RELIEF))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      sideKeyBezel: boxPiece(
        [
          RELIEF,
          scaled<string>(sideButton.opening, keyLength),
          scaled<string>(sideButton.plate, keyBreadth),
        ],
        {
          matter: "aluminium",
          drawn: true,
          at: [difference<string>(side, scaled<never>(0.5, RELIEF)), keyAtY, 0],
        },
      ),
      sideKeyStem: boxPiece(
        [keyStemDepth, keyLength, keyBreadth],
        {
          matter: "aluminium",
          drawn: true,
          on: "sideButton",
          at: [
            difference<string>(side, scaled<string>(0.5, keyStemDepth)),
            keyAtY,
            0,
          ],
        },
      ),
      sideKey: boxPiece(
        [stroke, keyLength, keyBreadth],
        {
          matter: "aluminium",
          on: "sideButton",
          at: [
            sum<string>(side, scaled<string>(0.5, stroke)),
            keyAtY,
            0,
          ],
        },
      ),
    },
    moves: {
      sideButton: {
        type: "slide",
        range: [0, stroke],
        at: [sum<string>(side, stroke), keyAtY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
      },
    },
    sites: {
      grip: bodyGrip(
        [0, scaled<string>(hold.y, height), 0],
        "y-z",
        scaled<string>(hold.length, height),
        face,
        { matter: "glass" },
      ),
      pinch: bodyGrip([0, hold.pinch, 0], "x-z", width, face, { matter: "glass" }),
      selfiePinch: bodyGrip(
        [scaled<string>(selfie.x, width), scaled<string>(selfie.y, height), 0],
        "y-z",
        scaled<string>(selfie.length, height),
        face,
        { matter: "glass" },
      ),
      topEdge: bodyGrip([0, height, 0], "x+y", width, face, { matter: "aluminium" }),
      face: {
        at: [0, middle, face],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: scaled<string>(display.width, width),
          depth: scaled<string>(display.height, height),
        },
        matter: "glass",
      },
      earpiece: {
        at: receiver,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: scaled<string>(earpiece.width, width),
          depth: scaled<string>(earpiece.height, height),
        },
        matter: "glass",
      },
      lens: {
        at: lensAt,
        turn: OBJECT_TURNS.NEG_X_FACING_NEG_Z,
        surface: { type: "round", radius: scaled<string>(scaled<never>(0.5, lens.diameter), width) },
        matter: "glass",
      },
      microphone: {
        at: [0, 0, face],
        turn: tilted("x", 135),
        surface: {
          type: "rectangle",
          width: scaled<string>(microphone.width, width),
          depth: scaled<string>(microphone.depth, thickness),
        },
      },
      sideButtonPush: {
        at: [sum<string>(side, stroke), keyAtY, 0],
        turn: BAR_LAYS["y+x"].site,
        surface: {
          type: "rectangle",
          width: keyLength,
          depth: keyBreadth,
        },
        height: keyRoom,
        matter: "aluminium",
        on: "sideButton",
      },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(device, sizing) },
    joins: {},
    ...forwarded("drawn", device),
  });
}
