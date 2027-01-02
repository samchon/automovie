import { FINGER_RING_REFERENCE } from "./FINGER_RING_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFingerRing } from "../../../../templates/props/AutoMovieArchetypeFingerRing";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { tilted } from "../object-parts/tilted";
import { torusPiece } from "../stand-forms/torusPiece";
import { FINGER_RING_BANDS } from "./FINGER_RING_BANDS";
import { FINGER_RING_COLORS } from "./FINGER_RING_COLORS";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/** A plain round-wire finger ring centred in the XY plane with finger axis along `+Z`. */
export function declareFingerRingPart(
  params: AutoMovieArchetypeFingerRing.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFingerRing.REFERENCE = FINGER_RING_REFERENCE;
  const { size, kg } = ownSizes(
    {
      circumference: publishedSize(FINGER_RING_BANDS.circumference),
      wire: reference.wire,
      mass: reference.mass,
    },
    params,
  );
  const colors = { ...FINGER_RING_COLORS, ...params.colors };
  const { circumference, wire } = size;
  const tube: Measure = times(0.5, wire);
  const radius: Measure = plus(MEASURE.over(circumference, times(2, Math.PI)), tube);

  return declareObjectPart({
    kg,
    pieces: {
      band: torusPiece(radius, tube, {
        matter: "steel",
        color: colors.band,
        turn: tilted("x", 90),
        on: "spin",
      }),
    },
    rig: {
      symmetries: sidesAlike([["leftGrip", "rightGrip"]], "x", [{ of: "spin" }]),
    },
    moves: {
      spin: {
        type: "hinge",
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        range: "endless",
      },
    },
    sites: {
      wear: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: lessRadius(radius, tube) },
        matter: "steel",
      },
      grip: {
        on: "spin",
        at: [0, radius, 0],
        surface: { type: "span", length: wire, radius: tube },
        matter: "steel",
      },
      leftGrip: {
        on: "spin",
        at: [radius, 0, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: wire, radius: tube },
        matter: "steel",
      },
      rightGrip: {
        on: "spin",
        at: [times(-1, radius), 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: wire, radius: tube },
        matter: "steel",
      },
    },
  });
}

function lessRadius(radius: Measure, tube: Measure): Measure {
  return MEASURE.less(radius, tube);
}
