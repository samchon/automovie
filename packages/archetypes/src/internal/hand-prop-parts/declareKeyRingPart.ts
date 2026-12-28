import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { MEASURE } from "../authored-measures/MEASURE";
import { KEY_BLADE_CORNERS } from "../device-parts/KEY_BLADE_CORNERS";
import { circleOutline } from "../device-parts/circleOutline";
import { keyBladeOutline } from "../device-parts/keyBladeOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { SPLIT_RING } from "../key-ring/SPLIT_RING";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { tilted } from "../object-parts/tilted";
import { composedTurn } from "../part-templates/composedTurn";
import { torusPiece } from "../stand-forms/torusPiece";
import { cutPiece } from "./cutPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine } = MEASURE;

/** Keys on a ring whose author counts none. With them the reference bunch has its mass. */
const KEYS: number = 4;

/**
 * A split ring in the XY plane about the origin with keys that fan out from its lowest point,
 * each square to the wire and swinging about it.
 */
export function declareKeyRingPart(
  params: AutoMovieArchetypeKeyRing.IPartParams,
  reference: typeof AutoMovieArchetypeKeyRing.REFERENCE,
): IAutoMoviePartAssembly {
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
  const count: number = params.keyCount ?? KEYS;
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
      ...torusPiece(ring, wire, { ...steel, turn: OBJECT_TURNS.Y_TO_POS_Z }),
      drawing: SPLIT_RING,
    },
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const components: Record<string, IObjectPart.IComponent> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    ringLoop: {
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "round", radius: less(ring, wire) },
    },
  };
  for (let index: number = 0; index < count; ++index) {
    const name: string = `key${index}`;
    const degrees: number = (index - (count - 1) / 2) * step;
    const fan: IObjectPart.Turn = tilted("z", degrees);
    const [across, down]: readonly [Measure, Measure] = [sine(degrees), cosine(degrees)];
    /** A place on the key's middle line, so far below the edge that hangs on the wire. */
    const at = (below: Measure): IObjectPart.Point => [
      times(across, plus(hangs, below)),
      times(times(-1, down), plus(hangs, below)),
      0,
    ];
    // The key's own `+X` points down its blade and its own `+Z` along the wire.
    const lying = { on: name, turn: composedTurn(fan, OBJECT_TURNS.DOWN_FACING_NEG_Z) } as const;
    moves[name] = {
      type: "hinge",
      range: [times(-1, swingTravel), swingTravel],
      at: at(0),
      turn: composedTurn(fan, OBJECT_TURNS.Y_TO_POS_X),
    };
    if (params.key !== undefined) {
      components[name] = {
        ...lying,
        part: params.key,
        at: at(0),
        sites: { [`${name}Bow`]: "bow", [`${name}Blade`]: "blade" },
      };
      continue;
    }
    pieces[`${name}Bow`] = cutPiece(
      roundedOutline(bowLength, keyWidth, corner),
      keyThickness,
      less(
        less(times(bowLength, keyWidth), times(4 - Math.PI, times(corner, corner))),
        times(Math.PI, times(hole, hole)),
      ),
      {
        ...steel,
        ...lying,
        at: at(less(times(0.5, bowLength), setback)),
        holes: [
          circleOutline(hole, { x: plus(less(setback, times(0.5, bowLength)), hole), y: 0 }),
        ],
      },
    );
    pieces[`${name}Blade`] = cutPiece(
      keyBladeOutline(bladeLength, bladeWidth, corners),
      keyThickness,
      times(enclosed(corners), times(bladeLength, bladeWidth)),
      { ...steel, ...lying, at: at(less(bowLength, plus(setback, root))) },
    );
    // The solid of the bow between its hole and its shoulder.
    const solid: Measure = less(bowLength, plus(setback, holeDiameter));
    sites[`${name}Bow`] = {
      ...steel,
      on: name,
      at: at(plus(holeDiameter, times(0.5, solid))),
      turn: composedTurn(fan, OBJECT_TURNS.Y_TO_POS_X_ROLL),
      surface: { type: "span", length: solid, radius: times(0.5, keyThickness) },
    };
    sites[`${name}Blade`] = {
      ...steel,
      on: name,
      at: at(less(keyLength, setback)),
      turn: composedTurn(fan, OBJECT_TURNS.Y_TO_NEG_Y),
      surface: { type: "point" },
    };
  }
  return declareObjectPart({ kg, pieces, moves, components, sites });
}

/** What the corners of a blade enclose, of its length times its width. */
function enclosed(corners: readonly AutoMovieArchetypeKeyRing.ICut[]): number {
  return corners.reduce((sum, { along, across }, index) => {
    const next: AutoMovieArchetypeKeyRing.ICut = corners[(index + 1) % corners.length]!;
    return sum + 0.5 * (along * next.across - next.along * across);
  }, 0);
}
