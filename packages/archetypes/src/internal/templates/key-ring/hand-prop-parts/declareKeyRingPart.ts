import { KEY_RING_REFERENCE } from "./KEY_RING_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../../../templates/props/AutoMovieArchetypeKeyRing";
import { MEASURE } from "../authored-measures/MEASURE";
import { KEY_BLADE_CORNERS } from "../device-parts/KEY_BLADE_CORNERS";
import { circleOutline } from "../device-parts/circleOutline";
import { keyBladeOutline } from "../device-parts/keyBladeOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { SPLIT_RING } from "../key-ring/SPLIT_RING";
import { KEY_RING_COLORS } from "../key-ring/KEY_RING_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedFrame } from "../part-templates/turnedFrame";
import { torusPiece } from "../stand-forms/torusPiece";
import { cutPiece } from "./cutPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Only an omitted count selects the reference bunch. */
const DEFAULT_KEYS = 4;
const MINIMUM_KEYS = 0;

/**
 * A split ring in the XY plane about the origin with keys that fan out from its lowest point,
 * each square to the wire and swinging about it.
 */
export function declareKeyRingPart(
  params: AutoMovieArchetypeKeyRing.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeKeyRing.REFERENCE = KEY_RING_REFERENCE;
  const colors = { ...KEY_RING_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [
    params.keyCount,
    params.key,
    params.blade,
    params.bowLength,
    params.holeDiameter,
    params.holeSetback,
    params.bladeWidth,
    params.bladeRoot,
    params.cornerRadius,
  ]);
  const { keyLength, keyWidth, keyThickness, swingTravel, wireDiameter } = size;
  const stated: number = params.keyCount ?? DEFAULT_KEYS;
  const step: number = params.keyStep ?? reference.keyStep;
  const wire: Measure = times(0.5, wireDiameter);
  const ring: Measure = times(0.5, size.ringDiameter);
  const bowLength: Measure = params.bowLength ?? keyWidth;
  const holeDiameter: Measure = params.holeDiameter ?? times(0.34, keyWidth);
  const setback: Measure = params.holeSetback ?? times(0.08, keyWidth);
  const bladeWidth: Measure = params.bladeWidth ?? times(0.36, keyWidth);
  const root: Measure = params.bladeRoot ?? times(0.04, keyWidth);
  const corner: Measure = params.cornerRadius ?? times(0.35, keyWidth);
  const hole: Measure = times(0.5, holeDiameter);
  const corners = params.blade ?? KEY_BLADE_CORNERS;
  const bladeLength: Measure = plus(less(keyLength, bowLength), root);
  // From the ring's middle to the edge of a hole that hangs on the wire.
  const hangs: Measure = less(ring, plus(wire, params.play ?? times(0.05, wireDiameter)));
  const steel = { matter: "steel" } as const;

  const pieces: Record<string, IObjectPart.IPiece> = {
    ring: {
      ...torusPiece(ring, wire, { ...steel, color: colors.ring, turn: OBJECT_TURNS.Y_TO_POS_Z }),
      drawing: SPLIT_RING,
    },
  };
  const keys: Record<string, IObjectPart.IPiece> = {};
  const fixed: Record<string, IObjectPart.IPlaced> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const components: Record<string, IObjectPart.IComponent> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    ringLoop: {
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "round", radius: less(ring, wire) },
    },
  };
  const contacts: Record<string, IObjectPart.ISite> = {};
  const index = { dimension: "{key}" } as const;
  const name = "key{key}";
  const degrees = times(less(index, times(0.5, less(stated, 1))), step);
  const carrier = "hanger{key}";
  fixed[carrier] = turnedFrame("z", degrees);
  /** A place on the key's middle line, so far below the edge that hangs on the wire. */
  const at = (below: Measure): IObjectPart.Point => [0, times(-1, plus(hangs, below)), 0];
  // The key's own `+X` points down its blade and its own `+Z` along the wire.
  const lying = { on: name, turn: OBJECT_TURNS.DOWN_FACING_NEG_Z } as const;
  moves[name] = {
    on: carrier,
    type: "hinge",
    range: [times(-1, swingTravel), swingTravel],
    at: at(0),
    turn: OBJECT_TURNS.Y_TO_POS_X,
  };
  if (params.key !== undefined) {
    components[name] = {
      ...lying,
      part: params.key,
      at: at(0),
      sites: { [`${name}Bow`]: "bow", [`${name}Blade`]: "blade" },
    };
  } else {
    keys[`${name}Bow`] = cutPiece(
      roundedOutline(bowLength, keyWidth, corner),
      keyThickness,
      {
        ...steel,
        color: colors.bow,
        ...lying,
        at: at(less(times(0.5, bowLength), setback)),
        holes: [
          circleOutline(hole, { x: plus(less(setback, times(0.5, bowLength)), hole), y: 0 }),
        ],
      },
    );
    keys[`${name}Blade`] = cutPiece(
      keyBladeOutline(bladeLength, bladeWidth, corners),
      keyThickness,
      { ...steel, color: colors.blade, ...lying, at: at(less(bowLength, plus(setback, root))) },
    );
    // The solid of the bow between its hole and its shoulder.
    const solid: Measure = less(bowLength, plus(setback, holeDiameter));
    contacts[`${name}Bow`] = {
      ...steel,
      on: name,
      at: at(plus(holeDiameter, times(0.5, solid))),
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      surface: { type: "span", length: solid, radius: times(0.5, keyThickness) },
    };
    contacts[`${name}Blade`] = {
      ...steel,
      on: name,
      at: at(less(keyLength, setback)),
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "point" },
    };
  }
  return declareObjectPart({
    kg, pieces, sites,
    groups: [{
      count: { name: "keyCount", value: stated, least: MINIMUM_KEYS, reason: "A ring can stand empty." },
      index: "key",
      each: { pieces: keys, fixed, moves, components, sites: contacts },
    }],
  });
}
