import { SCUBA_SET_PUBLIC_REFERENCE } from "./SCUBA_SET_PUBLIC_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeScubaSet } from "../../../../templates/props/AutoMovieArchetypeScubaSet";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { rodPiece } from "../object-parts/rodPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { SCUBA_SET_COLORS } from "./SCUBA_SET_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A scuba cylinder on a buoyancy jacket centred on its back plate, `+Z` away from the diver. */
export function declareScubaSetPart(
  params: AutoMovieArchetypeScubaSet.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeScubaSet.REFERENCE = SCUBA_SET_PUBLIC_REFERENCE;
  const { size, kg } = ownSizes(reference, params);
  const colors = { ...SCUBA_SET_COLORS, ...params.colors };
  const {
    length,
    diameter,
    jacketWidth,
    jacketHeight,
    jacketDepth,
    plateDepth,
    bandWidth,
    bandHeight,
    valveDiameter,
    valveHeight,
    firstDiameter,
    hoseDiameter,
    hoseSide,
    secondDiameter,
    secondDepth,
    mouthSide,
    mouthRise,
    mouthReach,
  } = size;

  const cylR: Measure = times(0.5, diameter);
  const halfLen: Measure = times(0.5, length);
  const plateFull: Measure = plus(plateDepth, times(0.25, diameter));
  const cylZ: Measure = plus(plateDepth, cylR);
  const firstY: Measure = plus(halfLen, valveHeight);
  const mouthY: Measure = plus(halfLen, mouthRise);
  const mouthZ: Measure = times(-1, mouthReach);
  const hoseR: Measure = times(0.5, hoseDiameter);

  const second: IObjectPart.Point = [mouthSide, mouthY, less(mouthZ, times(0.5, secondDepth))];
  const set = declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        jacket: boxPiece([jacketWidth, jacketHeight, jacketDepth], {
          matter: "fabric",
          color: colors.jacket,
          mount: [0, 0, times(0.5, jacketDepth)],
          yields: params.sheet && { type: "sheet", along: "y", ...params.sheet },
        }),
        plate: boxPiece([bandWidth, bandHeight, plateFull], {
          matter: "plastic",
          color: colors.jacket,
          at: [0, 0, times(0.5, plateFull)],
        }),
        cylinder: rodPiece(cylR, length, {
          matter: "steel",
          color: colors.cylinder,
          at: [0, 0, cylZ],
        }),
        valve: rodPiece(times(0.5, valveDiameter), valveHeight, {
          matter: "steel",
          color: colors.valve,
          at: [0, plus(halfLen, times(0.5, valveHeight)), cylZ],
        }),
        "first-stage": ballPiece(times(0.5, firstDiameter), {
          matter: "steel",
          color: colors.valve,
          at: [0, firstY, cylZ],
        }),
        "second-stage": rodPiece(times(0.5, secondDiameter), secondDepth, {
          matter: "plastic",
          color: colors.regulator,
          at: second,
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
        hose: {
          shape: {
            type: "path",
            points: [
              { x: 0, y: firstY, z: cylZ },
              { x: hoseSide, y: firstY, z: cylZ },
              { x: hoseSide, y: mouthY, z: mouthZ },
              { x: second[0], y: second[1], z: second[2] },
            ],
            radius: hoseR,
            round: true,
          },
          matter: "rubber",
          color: colors.regulator,
          ...(params.hose !== undefined
            ? {
                ports: {
                  mouth: placedPort({ at: second, turn: OBJECT_TURNS.Y_TO_POS_Z }),
                },
                mount: [0, firstY, cylZ],
                at: [0, firstY, cylZ],
                yields: { type: "cord", matter: params.hose },
              }
            : {}),
        },
      },
      FITTING_DETAILS.scubaSet,
    ),
    sites: {
      wear: {
        at: [0, 0, times(-1, jacketDepth)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      regulator: {
        at: [mouthSide, mouthY, mouthZ],
        surface: { type: "point" },
        matter: "plastic",
      },
      hosePort: {
        at: [0, firstY, cylZ],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
  if (!params.hose) return set;
  return AutoMovieArchetypePart.assemble({
    ...set,
    joins: {
      ...set.joins,
      "second-stageMount": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hose", "mouth"), AutoMovieArchetypePart.ref("second-stage", "base")),
    },
  });
}
