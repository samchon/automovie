import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFloorSlider } from "../../../../templates/gym/AutoMovieArchetypeFloorSlider";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";

/** A round plate that slides on the floor over the origin, with a pad on it. */
export function declareFloorSliderPart({
  diameter = 0.1778,
  thickness = 0.012,
  base = 0.004,
  massKg = 0.159,
  underside = "plastic",
  topside = "foam",
  friction,
  ...input
}: AutoMovieArchetypeFloorSlider.IPartParams = {}): IAutoMoviePartAssembly {
  const colors = { ...STRENGTH_COLORS.floorSlider, ...input.colors };
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const pad: IStandingBodies.Measure = MEASURE.less(thickness, base);
  return declareStandingBodies({
    base: "slider",
    bodies: {
      slider: {
        solids: {
          // The two divide the weight as polyethylene and foam rubber of their thickness do.
          base: {
            shape: roundRod(base, radius),
            material: underside,
            color: colors.plate,
            share: MEASURE.times(MATERIAL_DENSITIES.polyethylene, base),
            drawing: dressOf(STRENGTH_DRESSES.floorSlider, "base"),
          },
          pad: {
            shape: roundRod(pad, radius),
            at: [0, base, 0],
            material: topside,
            color: colors.pad,
            share: MEASURE.times(MATERIAL_DENSITIES.foamRubber, pad),
            drawing: dressOf(STRENGTH_DRESSES.floorSlider, "pad"),
          },
        },
        sites: {
          tread: { at: [0, thickness, 0], surface: { type: "round", radius } },
        },
      },
    },
    totalKg: massKg,
    ...(friction !== undefined
      ? { rig: { materials: [{ id: underside, pairs: friction }] } }
      : {}),
  });
}
