import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { pointAgainst } from "../animal-parts/pointAgainst";
import { tintedFitting } from "../animal-parts/tintedFitting";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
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
  const over: Measure = M.plus(neck.radius, M.plus(clearance, radius));
  const place = (point: IStandingBodies.Point): IStandingBodies.Point => {
    const [x, y, z] = pointAgainst(neck.lean, point);
    return [x, M.plus(neckAt, y), M.less(z, over)];
  };
  const hitch = declareOpenHook(
    "hitch",
    hook,
    [0, 0, 0],
    // The hook's rear upright stands a bar's radius ahead of the beam.
    [0, 0, M.plus(radius, M.times(0.5, hook.opening), M.times(2, hook.radius))],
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
            at: [M.times(-0.5, width), neckAt, M.times(-1, over)],
            turn: PART_FRAMES.Y_TO_POS_X,
            ...wood,
          },
          yokeBearing: {
            shape: {
              type: "box",
              width: M.times(2, radius),
              height: M.times(2, radius),
              depth: M.plus(clearance, radius),
            },
            at: [0, neckAt, M.times(-1, M.plus(neck.radius, M.times(0.5, M.plus(clearance, radius))))],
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
