import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { DESK_TOOLS_COLORS } from "../desk-tools/DESK_TOOLS_COLORS";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** A rubber stamp on its die, its mount under a turned handle. */
export function declareRubberStampPart(
  params: AutoMovieArchetypeDeskTools.IStampPartParams,
  reference: (typeof AutoMovieArchetypeDeskTools.REFERENCE)["rubberStamp"],
  stock: AutoMovieArchetypeDeskTools.IStampBuild,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const colors = { ...DESK_TOOLS_COLORS.rubberStamp, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { faceWidth: width, faceDepth: depth, baseHeight: base, handleHeight: handle } = size;
  const radius: Measure = scaled<string>(0.5, size.handleDiameter);
  const [foot, second, ...rest] = build.handle.map((row) => ({
    y: scaled<string>(row.at, handle),
    radius: scaled<string>(row.radius, radius),
  }));
  return declareObjectPart({
    kg,
    pieces: {
      die: {
        ...boxPiece([width, scaled<string>(build.die, base), depth], {
          matter: "rubber",
          color: colors.die,
          at: [0, scaled<string>(scaled<never>(0.5, build.die), base), 0],
        }),
        drawing: JOINERY_DRESSES.board,
      },
      mount: boxPiece([width, scaled<string>(difference<never>(1, build.die), base), depth], {
        matter: "wood",
        color: colors.mount,
        at: [0, scaled<string>(scaled<never>(0.5, sum<never>(1, build.die)), base), 0],
        bevel: scaled<string>(0.05, base),
      }),
      handle: turnedPiece([foot!, second!, ...rest], {
        matter: "wood",
        color: colors.handle,
        at: [0, base, 0],
      }),
    },
    sites: {
      grip: bodyGrip(
        [0, sum<string>(base, scaled<string>(0.5, handle)), 0],
        "y+z",
        handle,
        radius,
        { matter: "wood" },
      ),
      stampFace: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth },
        matter: "rubber",
      },
    },
  });
}
