import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageSpongeRammer } from "../../../../templates/props/AutoMovieArchetypeStageSpongeRammer";
import { MEASURE } from "../authored-measures/MEASURE";
import { FIELD_IMPLEMENTS_ASH } from "../hand-tool-geometry/FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_HEAD_WOODS } from "../hand-tool-geometry/FIELD_IMPLEMENTS_HEAD_WOODS";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "../hand-tool-geometry/FIELD_IMPLEMENTS_SPONGE_RAMMER";
import { STAGE_SPONGE_RAMMER_BUILD } from "../hand-tool-geometry/STAGE_SPONGE_RAMMER_BUILD";
import { STAGE_SPONGE_RAMMER_COLORS } from "../hand-tool-geometry/STAGE_SPONGE_RAMMER_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A 6-pdr field gun sponge and rammer standing along `+Y`, rammer at origin and sponge at top. */
export function declareStageSpongeRammerPart(
  params: AutoMovieArchetypeStageSpongeRammer.IPartParams = {},
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: FIELD_IMPLEMENTS_SPONGE_RAMMER.length,
      shaftDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.staff,
      rammerLength: FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer,
      rammerDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.rammerDiameter,
      neckDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.neckDiameter,
      spongeLength: FIELD_IMPLEMENTS_SPONGE_RAMMER.sponge,
      spongeDiameter: FIELD_IMPLEMENTS_SPONGE_RAMMER.spongeDiameter,
      loops: FIELD_IMPLEMENTS_SPONGE_RAMMER.loops,
      woolMass: FIELD_IMPLEMENTS_SPONGE_RAMMER.wool,
      mass: FIELD_IMPLEMENTS_SPONGE_RAMMER.mass,
    },
    params,
    [params.build],
  );
  const build = { ...STAGE_SPONGE_RAMMER_BUILD, ...params.build };
  const colors = { ...STAGE_SPONGE_RAMMER_COLORS, ...params.colors };
  const {
    length,
    shaftDiameter,
    rammerLength,
    rammerDiameter,
    neckDiameter,
    spongeLength,
    spongeDiameter,
    loops,
    woolMass,
  } = size;

  const rammerBody: Measure = times(less(1, build.neck), rammerLength);
  const neckLen: Measure = times(build.neck, rammerLength);
  const staffLen: Measure = less(length, plus(rammerLength, spongeLength));
  const spongeR: Measure = plus(times(0.5, spongeDiameter), loops);
  const staffMidY: Measure = plus(rammerLength, times(0.5, staffLen));

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        rammer: rodPiece(times(0.5, rammerDiameter), rammerBody, {
          matter: "wood",
          kgPerM3: FIELD_IMPLEMENTS_HEAD_WOODS.rammer,
          color: colors.rammer,
          at: [0, times(0.5, rammerBody), 0],
        }),
        neck: rodPiece(times(0.5, neckDiameter), neckLen, {
          matter: "wood",
          kgPerM3: FIELD_IMPLEMENTS_HEAD_WOODS.rammer,
          color: colors.rammer,
          at: [0, plus(rammerBody, times(0.5, neckLen)), 0],
        }),
        staff: rodPiece(times(0.5, shaftDiameter), staffLen, {
          matter: "wood",
          kgPerM3: FIELD_IMPLEMENTS_ASH,
          color: colors.staff,
          at: [0, staffMidY, 0],
        }),
        sponge: rodPiece(spongeR, spongeLength, {
          matter: "fabric",
          kg: woolMass,
          yields: params.squeeze,
          color: colors.sponge,
          at: [0, less(length, times(0.5, spongeLength)), 0],
        }),
      },
      PROP_DETAILS.spongeRammer,
    ),
    sites: {
      face: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: times(0.5, rammerDiameter) },
        matter: "wood",
      },
      rammer: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: times(0.5, rammerDiameter) },
        matter: "wood",
      },
      grip: bodyGrip([0, staffMidY, 0], "y-z", staffLen, times(0.5, shaftDiameter), {
        matter: "wood",
      }),
      tip: {
        at: [0, length, 0],
        surface: { type: "round", radius: spongeR },
        matter: "fabric",
      },
      sponge: {
        at: [0, length, 0],
        surface: { type: "round", radius: spongeR },
        matter: "fabric",
      },
    },
  });
}
