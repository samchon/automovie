import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { COMB_COLORS } from "../handheld-accessories/COMB_COLORS";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

/** Estimated teeth of a pocket comb: how many, a gap by a tooth, their height and thickness by the comb's. */
const TEETH = { teeth: 38, gap: 2 / 3, height: 0.6, thickness: 0.6 } as const;

/** A pocket comb along `+Z` on its teeth, its spine above them. */
export function declareCombPart(
  params: AutoMovieArchetypeComb.IPartParams,
  reference: typeof AutoMovieArchetypeComb.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: reference.length,
      width: reference.width,
      thickness: reference.thickness,
      mass: reference.mass,
    },
    params,
    [params.teeth, params.toothGap, params.toothHeight, params.toothThickness],
  );
  const { length, width, thickness } = size;
  const tooth: Measure = params.toothHeight ?? scaled<string>(TEETH.height, width);
  const thin: Measure = params.toothThickness ?? scaled<string>(TEETH.thickness, thickness);
  const count: number = params.teeth ?? TEETH.teeth;
  const gap: number = params.toothGap ?? TEETH.gap;
  // The length in teeth: every tooth and the gaps between them.
  const run: number = count + (count - 1) * gap;
  const spine: Measure = difference<string>(width, tooth);
  const middle: Measure = scaled<string>(0.5, length);
  const height: Measure = sum<string>(tooth, scaled<string>(0.5, spine));
  const colors = { ...COMB_COLORS, ...params.colors };
  return declareObjectPart({
    kg,
    pieces: {
      spine: boxPiece([thickness, spine, length], {
        matter: "plastic",
        color: colors.spine,
        at: [0, height, middle],
        bevel: scaled<string>(0.2, thickness),
      }),
      // One solid stands for the row, as light as its teeth, which high detail shows.
      teeth: {
        ...boxPiece([thin, tooth, length], {
          matter: "plastic",
          color: colors.teeth,
          kgPerM3: (MATERIAL_DENSITIES.polypropylene * count) / run,
          at: [0, scaled<string>(0.5, tooth), middle],
        }),
        drawing: Sketch.group<string>(
          Array.from({ length: count }, (_, index) => ({
            form: Sketch.bevel<string>({
              width: thin,
              height: tooth,
              depth: scaled<string>(1 / run, length),
              inset: scaled<string>(0.1 / run, length),
            }),
            offset: {
              x: 0,
              y: 0,
              z: scaled<string>((0.5 + index * (1 + gap)) / run - 0.5, length),
            },
          })),
        ),
      },
    },
    sites: {
      grip: {
        at: [scaled<string>(0.5, thickness), height, middle],
        turn: BAR_LAYS["z+x"].site,
        surface: { type: "rectangle", width: length, depth: spine },
        matter: "plastic",
      },
      face: {
        at: [0, 0, middle],
        turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
        surface: { type: "rectangle", width: length, depth: thin },
        matter: "plastic",
      },
    },
  });
}
