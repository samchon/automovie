import { JEWELRY_SMALL_REFERENCE } from "./JEWELRY_SMALL_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../../../templates/props/AutoMovieArchetypeJewelrySmall";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { torusPiece } from "../stand-forms/torusPiece";
import { JEWELRY_COLORS } from "./JEWELRY_COLORS";
import { JEWELRY_DRESS } from "./JEWELRY_DRESS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const SWING_DEFAULT: number = 60;

/** Declare an earring, bracelet or decorative hairpin standing on `y = 0`. */
export function declareJewelrySmallPart(
  params: AutoMovieArchetypeJewelrySmall.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeJewelrySmall.REFERENCE = JEWELRY_SMALL_REFERENCE;
  const kind: AutoMovieArchetypeJewelrySmall.Kind = params.kind ?? "earring";
  if (kind === "bracelet") {
    return declareBraceletPart(
      params.kind === "bracelet" ? params : { ...params, kind: "bracelet" },
      reference.bracelet,
    );
  }
  if (kind === "decorativeHairpin") {
    return declareHairpinPart(
      params.kind === "decorativeHairpin" ? params : { ...params, kind: "decorativeHairpin" },
      reference.decorativeHairpin,
    );
  }
  return declareEarringPart(
    params.kind === "earring" ? params : { ...params, kind: "earring" },
    reference.earring,
  );
}

function declareEarringPart(
  params: Extract<AutoMovieArchetypeJewelrySmall.IPartParams, { kind?: "earring" }>,
  reference: typeof AutoMovieArchetypeJewelrySmall.REFERENCE.earring,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      hoopDiameter: reference.hoopDiameter,
      dropLength: reference.dropLength,
      stoneDiameter: reference.stoneDiameter,
      wire: reference.wire,
      swing: SWING_DEFAULT,
      mass: reference.mass,
    },
    params,
  );
  const colors = { ...JEWELRY_COLORS, ...params.colors };
  const side: "left" | "right" = params.side ?? "left";
  const { hoopDiameter, dropLength, stoneDiameter, wire, swing } = size;

  const stoneR: Measure = times(0.5, stoneDiameter);
  const tube: Measure = times(0.5, wire);
  const radius: Measure = less(times(0.5, hoopDiameter), tube);
  const foot: Measure = plus(plus(stoneDiameter, dropLength), tube);
  const centre: Measure = plus(foot, radius);
  const dropLen: Measure = less(foot, stoneR);
  const lobeSite: "leftLobeWear" | "rightLobeWear" =
    side === "left" ? "leftLobeWear" : "rightLobeWear";

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        stone: ballPiece(stoneR, {
          matter: "glass",
          color: colors.stone,
          at: [0, stoneR, 0],
          on: "dropSwing",
        }),
        drop: rodPiece(tube, dropLen, {
          matter: "steel",
          color: colors.wire,
          at: [0, plus(stoneR, times(0.5, dropLen)), 0],
          on: "dropSwing",
        }),
        hoop: torusPiece(radius, tube, {
          matter: "steel",
          color: colors.wire,
          at: [0, centre, 0],
          turn: tilted("x", 90),
        }),
      },
      JEWELRY_DRESS,
    ),
    moves: {
      dropSwing: {
        type: "hinge",
        at: [0, foot, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: [times(-1, swing), swing],
      },
    },
    sites: {
      [lobeSite]: {
        at: [0, plus(centre, less(radius, tube)), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "steel",
      },
      grip: {
        on: "dropSwing",
        at: [0, stoneR, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: stoneDiameter, radius: stoneR },
        matter: "glass",
      },
    },
  });
}

function declareBraceletPart(
  params: Extract<AutoMovieArchetypeJewelrySmall.IPartParams, { kind: "bracelet" }>,
  reference: typeof AutoMovieArchetypeJewelrySmall.REFERENCE.bracelet,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { diameter: reference.diameter, wire: reference.wire, mass: reference.mass },
    params,
  );
  const colors = { ...JEWELRY_COLORS, ...params.colors };
  const { diameter, wire } = size;
  const tube: Measure = times(0.5, wire);
  const radius: Measure = less(times(0.5, diameter), tube);

  return declareObjectPart({
    kg,
    pieces: {
      bangle: torusPiece(radius, tube, {
        matter: "steel",
        color: colors.wire,
        at: [0, tube, 0],
      }),
    },
    sites: {
      wristWear: {
        at: [0, tube, 0],
        surface: { type: "round", radius: less(radius, tube) },
        matter: "steel",
      },
      grip: {
        at: [0, tube, radius],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: wire, radius: tube },
        matter: "steel",
      },
    },
  });
}

function declareHairpinPart(
  params: Extract<AutoMovieArchetypeJewelrySmall.IPartParams, { kind: "decorativeHairpin" }>,
  reference: typeof AutoMovieArchetypeJewelrySmall.REFERENCE.decorativeHairpin,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: reference.length,
      wire: reference.wire,
      ornamentDiameter: reference.ornamentDiameter,
      mass: reference.mass,
    },
    params,
    [params.prongSpacing],
  );
  const colors = { ...JEWELRY_COLORS, ...params.colors };
  const { length, wire, ornamentDiameter } = size;
  const prongSpacing: Measure = params.prongSpacing ?? times(0.5, ornamentDiameter);
  const tube: Measure = times(0.5, wire);
  const ornamentR: Measure = times(0.5, ornamentDiameter);
  const halfSpacing: Measure = times(0.5, prongSpacing);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        leftProng: rodBetween(tube, [halfSpacing, ornamentR, 0], [halfSpacing, tube, length], {
          matter: "steel",
          color: colors.wire,
        }),
        rightProng: rodBetween(
          tube,
          [times(-1, halfSpacing), ornamentR, 0],
          [times(-1, halfSpacing), tube, length],
          { matter: "steel", color: colors.wire },
        ),
        ornament: ballPiece(ornamentR, {
          matter: "glass",
          color: colors.ornament,
          at: [0, ornamentR, 0],
        }),
      },
      JEWELRY_DRESS,
    ),
    sites: {
      hairWear: {
        at: [0, tube, length],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "steel",
      },
      grip: {
        at: [0, ornamentR, 0],
        surface: { type: "span", length: ornamentDiameter, radius: ornamentR },
        matter: "glass",
      },
    },
  });
}
