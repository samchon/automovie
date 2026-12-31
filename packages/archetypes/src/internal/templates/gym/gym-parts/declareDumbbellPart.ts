import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDumbbell } from "../../../../templates/gym/AutoMovieArchetypeDumbbell";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A steel handle along `X` between two round heads that lie on the floor, its middle over the
 * origin. The heads share what the handle leaves of the weight.
 */
export function declareDumbbellPart(
  input: AutoMovieArchetypeDumbbell.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    handle = 0.13,
    diameter = 0.03,
    // Two solid steel heads of these sizes and the handle weigh 8 kg.
    headDiameter = 0.114,
    headWidth = 0.0455,
    massKg = 8,
    material = "steel",
  } = input;
  const radius: Measure = MEASURE.times(0.5, diameter);
  const middle: Measure = MEASURE.times(0.5, headDiameter);
  const lying = (
    name: string,
    from: Measure,
    length: Measure,
    thick: Measure,
  ): Omit<IStandingBodies.ISolid, "material"> => ({
    shape: roundRod(length, thick),
    at: [from, middle, 0],
    turn: PART_FRAMES.Y_TO_POS_X_ROLL,
    drawing: dressOf(LOAD_DRESSES.dumbbell, name),
  });
  const colors = { ...LOAD_COLORS.dumbbell, ...input.colors };
  const head = (name: string, from: Measure): IStandingBodies.IWeighed => ({
    ...lying(name, from, headWidth, middle),
    material,
    color: colors.heads,
    weight: { type: "allocated" },
  });
  const half: Measure = MEASURE.times(0.5, handle);
  return declareStandingBodies({
    base: "dumbbell",
    bodies: {
      dumbbell: {
        solids: {
          handle: {
            ...lying("handle", MEASURE.times(-1, half), handle, radius),
            material: "steel",
            color: colors.handle,
            weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.steel },
          },
          leftHead: head("head-left", half),
          rightHead: head("head-right", MEASURE.times(-1, MEASURE.plus(half, headWidth))),
        },
        sites: {
          grip: {
            at: [0, middle, 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "span", length: handle, radius },
            holds: { turnX: { type: "open" } },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
