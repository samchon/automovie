import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { carvedForm } from "../detail-forms/carvedForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { vesselPiece } from "../object-parts/vesselPiece";
import { PET_BOWL_COLORS } from "../pet-bowl/PET_BOWL_COLORS";

type Measure = IObjectPart.Measure;

/** Thin where the thumb lies before the cup, and round at its end. */
const HANDLE = carvedForm("z", [
  [0, 1, 1, 3],
  [0.12, 0.7, 0.86, 3],
  [0.36, 0.66, 0.9, 3],
  [0.56, 1, 1, 3],
  [0.88, 1, 1, 3],
  [0.97, 0.8, 0.8, 2.6],
  [1, 0.5, 0.44],
]);

/** A scoop on the floor of its cup, its flat handle level with the rim along `+Z`. */
export function declareFoodScoopPart(
  params: AutoMovieArchetypePetBowl.IScoopPartParams,
  reference: AutoMovieArchetypePetBowl.IReference["foodScoop"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const colors = { ...PET_BOWL_COLORS.foodScoop, ...params.colors };
  const { cupDepth: height, wallThickness: wall, handleLength: length } = size;
  const rim: Measure = scaled<string>(0.5, size.cupDiameter);
  const bed: Measure = scaled<string>(0.5, size.cupBaseDiameter);
  const across: Measure = scaled<string>(0.5, size.handleWidth);
  const thick: Measure = scaled<string>(0.5, size.handleThickness);
  const level: Measure = difference<string>(height, thick);
  // The round end lies within the stated length.
  const straight: Measure = difference<string>(
    sum<string>(length, scaled<string>(0.5, wall)),
    thick,
  );
  const plastic = { matter: "plastic" } as const;
  return declareObjectPart({
    kg,
    pieces: {
      cup: vesselPiece(
        [
          { y: 0, radius: sum<string>(bed, wall) },
          { y: height, radius: rim },
        ],
        wall,
        wall,
        { ...plastic, color: colors.cup },
      ),
      // It begins in the middle of the wall.
      handle: {
        ...plastic,
        color: colors.handle,
        at: [0, level, difference<string>(rim, scaled<string>(0.5, wall))],
        shape: {
          type: "oval",
          across,
          along: thick,
          from: { part: null },
          to: { part: null, offset: { z: straight } },
          end: thick,
        },
        drawing: HANDLE,
      },
    },
    sites: {
      grip: bodyGrip(
        [0, level, sum<string>(rim, scaled<string>(0.5, length))],
        "z+y",
        length,
        thick,
        plastic,
      ),
      cup: { at: [0, wall, 0], surface: { type: "round", radius: bed }, ...plastic },
    },
  });
}
