import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFireExtinguisher } from "../../../../templates/props/AutoMovieArchetypeFireExtinguisher";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { FIRE_EXTINGUISHER_DRESS } from "../handheld-accessories/FIRE_EXTINGUISHER_DRESS";
import { FIRE_EXTINGUISHER_HEAD } from "../handheld-accessories/FIRE_EXTINGUISHER_HEAD";
import { FIRE_EXTINGUISHER_MODELS } from "../handheld-accessories/FIRE_EXTINGUISHER_MODELS";
import { FIRE_EXTINGUISHER_COLORS } from "../handheld-accessories/FIRE_EXTINGUISHER_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { torusPiece } from "../stand-forms/torusPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Density of a steel shell filled with powder, kg/m쨀, between those of the published units. */
const FILLED: number = 1150;

/** Along the handles to their free ends: the own `+X` to `-Z` and the own `+Y` up. */
const BACKWARD: IObjectPart.Turn = [0, Math.SQRT1_2, 0, Math.SQRT1_2];

/**
 * A stored-pressure extinguisher on its base with its horn toward `+Z`. The lever turns down
 * onto the carrying handle once the safety pin is out of its web.
 */
export function declareFireExtinguisherPart(
  params: AutoMovieArchetypeFireExtinguisher.IPartParams = {},
): IAutoMoviePartAssembly {
  const colors = { ...FIRE_EXTINGUISHER_COLORS, ...params.colors };
  const { size, kg } = ownSizes(FIRE_EXTINGUISHER_MODELS[params.kind ?? "lb5"], params, [
    params.head,
  ]);
  const head = { ...FIRE_EXTINGUISHER_HEAD, ...params.head };
  const { valveHeight, valveDepth, barWidth, handleThickness, leverThickness, leverGap } = head;
  const { cheekWidth, cheekDepth, webWidth, webDepth, pinSetback, pinReach, pinPull } = head;
  const { ringDiameter, ringWire, tipInset } = head;
  const { height, width, diameter } = size;
  const shoulder: Measure = less(height, head.headHeight);
  const over_ = (rise: Measure): Measure => plus(shoulder, rise);
  const bar: Measure = times(0.5, plus(width, valveDepth));
  const barZ: Measure = less(scaled<never>(0.5, valveDepth), times(0.5, bar));
  const back: Measure = times(-0.5, width);
  // The heights over the shoulder of the handle's and the lever's lower faces.
  const [handleY, leverY] = [valveHeight, sum<never>(sum<never>(valveHeight, handleThickness), leverGap)] as const;
  const pinY = sum<never>(sum<never>(valveHeight, handleThickness), scaled<never>(0.5, head.pinDiameter));
  const web = difference<never>(leverGap, head.pinDiameter);
  const ringX = sum<never>(pinReach, scaled<never>(0.5, ringDiameter));
  const steel = { matter: "steel", color: colors.valve } as const;
  const cheek = (sign: 1 | -1): IObjectPart.IPiece => {
    const tall = difference<never>(head.headHeight, valveHeight);
    return boxPiece([cheekWidth, tall, cheekDepth], {
      ...steel,
      at: [
        scaled<never>(0.5, scaled<never>(sign, sum<never>(barWidth, cheekWidth))),
        over_(sum<never>(valveHeight, scaled<never>(0.5, tall))),
        scaled<never>(0.5, difference<never>(valveDepth, cheekDepth)),
      ],
    });
  };
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        cylinder: rodPiece(times(0.5, quantity("diameter")), less(quantity("height"), head.headHeight), {
          ...steel,
          color: colors.cylinder,
          sizing: {
            draw: {
              family: "fireExtinguisher",
              units: { diameter: "m", height: "m" },
              limits: { diameter: authoredLimit("m", "The cylinder has a positive diameter.") },
              constraints: [{
                terms: { height: 1 },
                minimum: head.headHeight,
                open: "minimum",
                reason: "The cylinder must have positive height below the head.",
              }],
            },
            bindings: { height, diameter },
          },
          kgPerM3: FILLED,
          at: [0, times(0.5, shoulder), 0],
        }),
        valve: boxPiece([head.valveWidth, valveHeight, valveDepth], {
          ...steel,
          at: [0, over_(scaled<never>(0.5, valveHeight)), 0],
        }),
        handle: boxPiece([barWidth, handleThickness, bar], {
          ...steel,
          color: colors.levers,
          at: [0, over_(sum<never>(handleY, scaled<never>(0.5, handleThickness))), barZ],
        }),
        lever: boxPiece([barWidth, leverThickness, bar], {
          ...steel,
          color: colors.levers,
          at: [0, over_(sum<never>(leverY, scaled<never>(0.5, leverThickness))), barZ],
          on: "lever",
        }),
        web: boxPiece([webWidth, web, webDepth], {
          ...steel,
          color: colors.levers,
          at: [0, over_(difference<never>(leverY, scaled<never>(0.5, web))), times(-1, pinSetback)],
          on: "lever",
        }),
        cheekLeft: cheek(1),
        cheekRight: cheek(-1),
        pin: rodPiece(scaled<never>(0.5, head.pinDiameter), scaled<never>(2, pinReach), {
          ...steel,
          color: colors.pin,
          at: [0, over_(pinY), times(-1, pinSetback)],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          on: "pin",
        }),
        pinRing: torusPiece(scaled<never>(0.5, ringDiameter), scaled<never>(0.5, ringWire), {
          ...steel,
          color: colors.pin,
          at: [ringX, over_(pinY), times(-1, pinSetback)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          on: "pin",
        }),
        horn: rodPiece(scaled<never>(0.5, head.hornDiameter), times(0.5, less(width, valveDepth)), {
          matter: "plastic",
          color: colors.horn,
          at: [0, over_(head.hornHeight), times(0.25, plus(width, valveDepth))],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      },
      FIRE_EXTINGUISHER_DRESS,
    ),
    moves: {
      // Down until the free end meets the carrying handle.
      lever: {
        type: "hinge",
        range: [0, 90],
        stop: {
          point: [0, over_(leverY), back],
          plane: { at: [0, over_(sum<never>(handleY, handleThickness)), 0] },
        },
        at: [0, over_(sum<never>(leverY, scaled<never>(0.5, leverThickness))), scaled<never>(0.5, difference<never>(valveDepth, cheekDepth))],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
      pin: {
        type: "slide",
        range: [0, pinPull],
        at: [pinReach, over_(pinY), times(-1, pinSetback)],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
    },
    sites: {
      // One hand squeezes the lever to the carrying handle behind the valve.
      grip: {
        ...steel,
        at: [
          0,
          over_(scaled<never>(0.5, sum<never>(sum<never>(handleY, leverY), leverThickness))),
          times(-0.25, plus(width, valveDepth)),
        ],
        turn: BACKWARD,
        surface: {
          type: "span",
          length: times(0.5, less(width, valveDepth)),
          radius: scaled<never>(0.5, difference<never>(sum<never>(leverY, leverThickness), handleY)),
        },
      },
      leverTip: {
        ...steel,
        at: [0, over_(sum<never>(leverY, leverThickness)), plus(back, tipInset)],
        surface: { type: "rectangle", width: barWidth, depth: tipInset },
        on: "lever",
      },
      ring: {
        ...steel,
        at: [ringX, over_(pinY), times(-1, pinSetback)],
        surface: {
          type: "span",
          length: sum<never>(ringDiameter, ringWire),
          radius: scaled<never>(0.5, sum<never>(ringDiameter, ringWire)),
        },
        on: "pin",
      },
      nozzle: {
        at: [0, over_(head.hornHeight), times(-1, back)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: scaled<never>(0.5, head.hornDiameter) },
      },
    },
    rig: {
      couplings: [
        {
          // The lever is free once the pin's tail has left its web.
          type: "latch",
          id: "leverLock",
          locked: { of: "lever" },
          by: { of: "pin" },
          free: { least: sum<never>(pinReach, scaled<never>(0.5, webWidth)), most: pinPull },
        },
      ],
    },
  });
}
