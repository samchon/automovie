import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFireExtinguisher } from "../../models/props/equipment/AutoMovieArchetypeFireExtinguisher";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { FIRE_EXTINGUISHER_DRESS } from "../handheld-accessories/FIRE_EXTINGUISHER_DRESS";
import { FIRE_EXTINGUISHER_HEAD } from "../handheld-accessories/FIRE_EXTINGUISHER_HEAD";
import { FIRE_EXTINGUISHER_MODELS } from "../handheld-accessories/FIRE_EXTINGUISHER_MODELS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { torusPiece } from "../stand-forms/torusPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, root, arctangent, arcsine } = MEASURE;

/** Density of a steel shell filled with powder, kg/m³, between those of the published units. */
const FILLED: number = 1150;

/** Along the handles to their free ends: the own `+X` to `-Z` and the own `+Y` up. */
const BACKWARD: IObjectPart.Turn = [0, Math.SQRT1_2, 0, Math.SQRT1_2];

/**
 * A stored-pressure extinguisher on its base with its horn toward `+Z`. The lever turns down
 * onto the carrying handle once the safety pin is out of its web.
 */
export function declareFireExtinguisherPart(
  params: AutoMovieArchetypeFireExtinguisher.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(FIRE_EXTINGUISHER_MODELS[params.kind ?? "lb5"], params, [
    params.head,
  ]);
  const head = { ...FIRE_EXTINGUISHER_HEAD, ...params.head };
  const { valveHeight, valveDepth, barWidth, handleThickness, leverThickness, leverGap } = head;
  const { cheekWidth, cheekDepth, webWidth, webDepth, pinSetback, pinReach, pinPull } = head;
  const { ringDiameter, ringWire, tipInset } = head;
  const { height, width, diameter } = size;
  const shoulder: Measure = less(height, head.headHeight);
  const over_ = (rise: number): Measure => plus(shoulder, rise);
  const bar: Measure = times(0.5, plus(width, valveDepth));
  const barZ: Measure = less(valveDepth / 2, times(0.5, bar));
  const back: Measure = times(-0.5, width);
  // The heights over the shoulder of the handle's and the lever's lower faces.
  const [handleY, leverY] = [valveHeight, valveHeight + handleThickness + leverGap];
  const pinY: number = valveHeight + handleThickness + head.pinDiameter / 2;
  const web: number = leverGap - head.pinDiameter;
  const ringX: number = pinReach + ringDiameter / 2;
  // From the lever's hinge back to its lower edge at the free end.
  const free: Measure = less(bar, cheekDepth / 2);
  const swing: Measure = root(plus(times(free, free), (leverThickness * leverThickness) / 4));
  const steel = { matter: "steel" } as const;
  const cheek = (sign: 1 | -1): IObjectPart.IPiece => {
    const tall: number = head.headHeight - valveHeight;
    return boxPiece([cheekWidth, tall, cheekDepth], {
      ...steel,
      at: [
        (sign * (barWidth + cheekWidth)) / 2,
        over_(valveHeight + tall / 2),
        (valveDepth - cheekDepth) / 2,
      ],
    });
  };
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        cylinder: rodPiece(times(0.5, quantity("diameter")), less(quantity("height"), head.headHeight), {
          ...steel,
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
          at: [0, over_(valveHeight / 2), 0],
        }),
        handle: boxPiece([barWidth, handleThickness, bar], {
          ...steel,
          at: [0, over_(handleY + handleThickness / 2), barZ],
        }),
        lever: boxPiece([barWidth, leverThickness, bar], {
          ...steel,
          at: [0, over_(leverY + leverThickness / 2), barZ],
          on: "lever",
        }),
        web: boxPiece([webWidth, web, webDepth], {
          ...steel,
          at: [0, over_(leverY - web / 2), -pinSetback],
          on: "lever",
        }),
        cheekLeft: cheek(1),
        cheekRight: cheek(-1),
        pin: rodPiece(head.pinDiameter / 2, 2 * pinReach, {
          ...steel,
          at: [0, over_(pinY), -pinSetback],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          on: "pin",
        }),
        pinRing: torusPiece(ringDiameter / 2, ringWire / 2, {
          ...steel,
          at: [ringX, over_(pinY), -pinSetback],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          on: "pin",
        }),
        horn: rodPiece(head.hornDiameter / 2, times(0.5, less(width, valveDepth)), {
          matter: "plastic",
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
        range: [
          0,
          less(
            arcsine(over(leverThickness / 2 + leverGap, swing)),
            arctangent(over(leverThickness / 2, free)),
          ),
        ],
        at: [0, over_(leverY + leverThickness / 2), (valveDepth - cheekDepth) / 2],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
      pin: {
        type: "slide",
        range: [0, pinPull],
        at: [pinReach, over_(pinY), -pinSetback],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
    },
    sites: {
      // One hand squeezes the lever to the carrying handle behind the valve.
      grip: {
        ...steel,
        at: [
          0,
          over_((handleY + leverY + leverThickness) / 2),
          times(-0.25, plus(width, valveDepth)),
        ],
        turn: BACKWARD,
        surface: {
          type: "span",
          length: times(0.5, less(width, valveDepth)),
          radius: (leverY + leverThickness - handleY) / 2,
        },
      },
      leverTip: {
        ...steel,
        at: [0, over_(leverY + leverThickness), plus(back, tipInset)],
        surface: { type: "rectangle", width: barWidth, depth: tipInset },
        on: "lever",
      },
      ring: {
        ...steel,
        at: [ringX, over_(pinY), -pinSetback],
        surface: {
          type: "span",
          length: ringDiameter + ringWire,
          radius: (ringDiameter + ringWire) / 2,
        },
        on: "pin",
      },
      nozzle: {
        at: [0, over_(head.hornHeight), times(-1, back)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: head.hornDiameter / 2 },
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
          free: { least: pinReach + webWidth / 2, most: pinPull },
        },
      ],
    },
  });
}
