import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { MEASURE } from "../authored-measures/MEASURE";
import { FIELD_IMPLEMENTS_ASH } from "../hand-tool-geometry/FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_WORM } from "../hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import { STAGE_WORM_BUILD } from "../hand-tool-geometry/STAGE_WORM_BUILD";
import { STAGE_WORM_COLORS } from "../hand-tool-geometry/STAGE_WORM_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, sine, cosine } = MEASURE;

/** Helical control stations per turn for each iron branch path. */
const SAMPLES_PER_TURN: number = 12;

/** A 6-pdr field gun worm standing along `+Y` on its iron coil, ash staff above. */
export function declareStageWormPart(
  params: AutoMovieArchetypeStageWorm.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: FIELD_IMPLEMENTS_WORM.length,
      shaftDiameter: FIELD_IMPLEMENTS_WORM.staff,
      ironLength: FIELD_IMPLEMENTS_WORM.iron,
      socketLength: FIELD_IMPLEMENTS_WORM.socket,
      socketDiameter: FIELD_IMPLEMENTS_WORM.socketDiameter,
      neckDiameter: FIELD_IMPLEMENTS_WORM.neckDiameter,
      coilDiameter: FIELD_IMPLEMENTS_WORM.circle,
      branchDiameter: FIELD_IMPLEMENTS_WORM.branchDiameter,
      ironMass: FIELD_IMPLEMENTS_WORM.wormMass,
      mass: FIELD_IMPLEMENTS_WORM.mass,
    },
    params,
    [params.build],
  );
  const build = { ...STAGE_WORM_BUILD, ...params.build };
  const colors = { ...STAGE_WORM_COLORS, ...params.colors };
  const {
    length,
    shaftDiameter,
    ironLength,
    socketLength,
    socketDiameter,
    neckDiameter,
    coilDiameter,
    branchDiameter,
  } = size;

  const room: Measure = less(ironLength, socketLength);
  const out: Measure = times(0.5, less(coilDiameter, branchDiameter));
  const branchR: Measure = times(0.5, branchDiameter);
  const staffLen: Measure = less(length, ironLength);
  const staffMidY: Measure = plus(ironLength, times(0.5, staffLen));
  const steps: number = Math.max(4, Math.round(build.turns * SAMPLES_PER_TURN));
  const woundH: Measure = times(build.wound, room);

  const branchPath = (startDeg: number): IObjectPart.IPiece => {
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const share: number = i / steps;
      const degrees: number = startDeg + 360 * build.turns * share;
      return {
        x: times(cosine(degrees), out),
        y: times(share, woundH),
        z: times(times(-1, sine(degrees)), out),
      };
    });
    points.push({ x: 0, y: room, z: 0 });
    return {
      shape: { type: "path", points, radius: branchR, round: true },
      matter: "iron",
      color: colors.iron,
      volume: product<string>(Math.PI, branchR, branchR, room, 2),
    };
  };

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        branchLeft: branchPath(0),
        branchRight: branchPath(180),
        socket: turnedPiece(
          [
            { y: 0, radius: times(0.5, neckDiameter) },
            { y: socketLength, radius: times(0.5, socketDiameter) },
          ],
          { matter: "iron", color: colors.iron, at: [0, room, 0] },
        ),
        staff: rodPiece(times(0.5, shaftDiameter), staffLen, {
          matter: "wood",
          kgPerM3: FIELD_IMPLEMENTS_ASH,
          color: colors.staff,
          at: [0, staffMidY, 0],
        }),
      },
      PROP_DETAILS.worm,
    ),
    sites: {
      face: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: times(0.5, coilDiameter) },
        matter: "iron",
      },
      grip: bodyGrip([0, staffMidY, 0], "y-z", staffLen, times(0.5, shaftDiameter), {
        matter: "wood",
      }),
    },
  });
}
