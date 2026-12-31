import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { tintedFitting } from "../animal-parts/tintedFitting";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { roundRod } from "../part-templates/roundRod";
import { QUADRUPED_EQUIPMENT_COLORS } from "../quadruped-equipment/QUADRUPED_EQUIPMENT_COLORS";
import { declareOpenHook } from "./declareOpenHook";

type Measure = IStandingBodies.Measure;

/**
 * A crossbeam over the crest of the neck with its hitch hook ahead of it, both going with the
 * neck.
 *
 * A block on the crest bears the beam, which otherwise keeps its clearance from the neck.
 */
export function declareYokeFitting(
  { neck }: IQuadrupedFigure,
  { width, radius, neckAt, clearance, hook }: Readonly<AutoMovieArchetypeQuadrupedEquipment.IYoke>,
  stated: AutoMovieArchetypeQuadrupedEquipment.IParams["colors"],
): IQuadrupedFitting {
  const colors = { ...QUADRUPED_EQUIPMENT_COLORS, ...stated };
  /** From the neck's axis out to the beam's, over the crest. */
  const over: Measure = MEASURE.plus(neck.radius, MEASURE.plus(clearance, radius));
  const place = (point: IStandingBodies.Point): IStandingBodies.Point => {
    const [x, y, z] = pointAgainst(neck.lean, point);
    return [x, MEASURE.plus(neckAt, y), MEASURE.less(z, over)];
  };
  const hitch = declareOpenHook(
    "hitch",
    hook,
    [0, 0, 0],
    // The hook's rear upright stands a bar's radius ahead of the beam.
    [0, 0, MEASURE.plus(radius, MEASURE.times(0.5, hook.opening), MEASURE.times(2, hook.radius))],
    place,
  );
  const wood = {
    material: "wood",
    weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.oak },
  } as const;
  const yoke: IQuadrupedFitting = {
    on: {
      neck: {
        solids: {
          yokeBeam: {
            shape: roundRod(width, radius),
            at: [MEASURE.times(-0.5, width), neckAt, MEASURE.times(-1, over)],
            turn: PART_FRAMES.Y_TO_POS_X,
            ...wood,
          },
          yokeBearing: {
            shape: {
              type: "box",
              width: MEASURE.times(2, radius),
              height: MEASURE.times(2, radius),
              depth: MEASURE.plus(clearance, radius),
            },
            at: [0, neckAt, MEASURE.times(-1, MEASURE.plus(neck.radius, MEASURE.times(0.5, MEASURE.plus(clearance, radius))))],
            ...wood,
          },
          ...hitch.solids,
        },
        sites: {
          hitch: {
            at: hitch.face,
            turn: turnAgainst(neck.lean),
            holds: {},
            surface: { type: "point" },
          },
        },
      },
    },
  };
  return tintedFitting(yoke, colors.frame, colors.hook);
}
