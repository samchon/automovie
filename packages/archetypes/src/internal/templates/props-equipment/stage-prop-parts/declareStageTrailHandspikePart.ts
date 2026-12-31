import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageTrailHandspike } from "../../../../templates/props/AutoMovieArchetypeStageTrailHandspike";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "../hand-tool-geometry/FIELD_IMPLEMENTS_HANDSPIKE";
import { STAGE_TRAIL_HANDSPIKE_BUILD } from "../hand-tool-geometry/STAGE_TRAIL_HANDSPIKE_BUILD";
import { STAGE_TRAIL_HANDSPIKE_COLORS } from "../hand-tool-geometry/STAGE_TRAIL_HANDSPIKE_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { torusPiece } from "../stand-forms/torusPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A field carriage's trail handspike standing along `+Y` on its conical foot. */
export function declareStageTrailHandspikePart(
  params: AutoMovieArchetypeStageTrailHandspike.IPartParams = {},
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: FIELD_IMPLEMENTS_HANDSPIKE.length,
      footLength: FIELD_IMPLEMENTS_HANDSPIKE.conical,
      lowerDiameter: FIELD_IMPLEMENTS_HANDSPIKE.lower,
      largestDiameter: FIELD_IMPLEMENTS_HANDSPIKE.largest,
      upperDiameter: FIELD_IMPLEMENTS_HANDSPIKE.upper,
      stopHeight: FIELD_IMPLEMENTS_HANDSPIKE.stop,
      stopReach: FIELD_IMPLEMENTS_HANDSPIKE.stopReach,
      mass: FIELD_IMPLEMENTS_HANDSPIKE.mass,
    },
    params,
    [params.build],
  );
  const build = { ...STAGE_TRAIL_HANDSPIKE_BUILD, ...params.build };
  const colors = { ...STAGE_TRAIL_HANDSPIKE_COLORS, ...params.colors };
  const { length, footLength, lowerDiameter, largestDiameter, upperDiameter, stopHeight, stopReach } =
    size;
  const lowerR: Measure = times(0.5, lowerDiameter);
  const largestR: Measure = times(0.5, largestDiameter);
  const upperR: Measure = times(0.5, upperDiameter);
  const leverLen: Measure = less(length, footLength);
  const leverMidY: Measure = plus(footLength, times(0.5, leverLen));
  const pinY: Measure = less(stopHeight, times(0.5, build.stop));
  const stopLen: Measure = plus(largestR, stopReach);
  const strapY: Measure = less(length, build.strapInset);
  const strapOuter: Measure = plus(upperR, build.plate);
  const iron = { matter: "iron", kgPerM3: MATERIAL_DENSITIES.wroughtIron, color: colors.iron } as const;

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        foot: turnedPiece(
          [
            { y: 0, radius: lowerR },
            { y: footLength, radius: largestR },
          ],
          { matter: "wood", kgPerM3: MATERIAL_DENSITIES.hickory, color: colors.lever },
        ),
        lever: turnedPiece(
          [
            { y: 0, radius: largestR },
            { y: leverLen, radius: upperR },
          ],
          {
            matter: "wood",
            kgPerM3: MATERIAL_DENSITIES.hickory,
            color: colors.lever,
            at: [0, footLength, 0],
          },
        ),
        stop: rodPiece(times(0.5, build.stop), stopLen, {
          ...iron,
          at: [0, pinY, times(0.5, stopLen)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
        strap: rodPiece(strapOuter, build.strap, {
          ...iron,
          bore: upperR,
          at: [0, strapY, 0],
        }),
        ring: torusPiece(build.ring, build.bar, {
          ...iron,
          at: [0, strapY, plus(strapOuter, build.ring)],
          turn: tilted("z", 90),
        }),
      },
      PROP_DETAILS.handspike,
    ),
    sites: {
      face: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: lowerR },
        matter: "wood",
      },
      grip: bodyGrip([0, leverMidY, 0], "y-z", leverLen, times(0.5, plus(largestR, upperR)), {
        matter: "wood",
      }),
    },
  });
}
