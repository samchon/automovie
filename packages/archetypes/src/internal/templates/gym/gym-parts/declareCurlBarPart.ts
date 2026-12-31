import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCurlBar } from "../../../../templates/gym/AutoMovieArchetypeCurlBar";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";
import { sleevedFrame } from "./sleevedFrame";
import { weldedRod } from "./weldedRod";

type Measure = IStandingBodies.Measure;

/**
 * A bar bent into a shallow W: from its level middle either half falls by the camber along the
 * inner grip and rises back to the sleeves' axis along the outer one.
 */
export function declareCurlBarPart(
  input: AutoMovieArchetypeCurlBar.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    between = 0.8001,
    collar = 0.0254,
    loadable = 0.2667,
    sleeve = 0.0498,
    diameter = 0.0285,
    massKg = 13.6,
    // What solid steel of these sizes leaves the bent bar of the whole.
    frameKg = 4.3,
    middle = 0.1,
    inner = 0.13,
    outer = 0.13,
    camber = 0.045,
    material = "steel",
  } = input;
  const colors = { ...STRENGTH_COLORS.curlBar, ...input.colors };
  const radius: Measure = MEASURE.times(0.5, diameter);
  const first: Measure = MEASURE.times(0.5, middle);
  const second: Measure = MEASURE.plus(first, inner);
  const third: Measure = MEASURE.plus(second, outer);
  const at = (x: Measure, y: Measure = 0): IStandingBodies.Point => [x, y, 0];
  const across = (side: 1 | -1, x: Measure): Measure => MEASURE.times(side, x);
  const low: Measure = MEASURE.times(-1, camber);
  const slant = (run: Measure): Measure => ({
    function: "sqrt",
    of: MEASURE.plus(MEASURE.times(run, run), MEASURE.times(camber, camber)),
  });
  const rod = (
    name: string,
    from: IStandingBodies.Point,
    length: Measure,
    turn: IStandingBodies.Turn | IStandingBodies.IFacing,
  ): Record<string, IStandingBodies.Solid> => ({
    [name]: {
      material,
      color: colors.bar,
      weight: { type: "allocated" },
      shape: roundRod(length, radius),
      at: from,
      turn,
      drawing: dressOf(STRENGTH_DRESSES.curlBar, name),
    },
  });
  /** A bend, drawn round where two rods meet. */
  const bend = (
    name: string,
    where: IStandingBodies.Point,
  ): Record<string, IStandingBodies.Solid> => ({
    [name]: {
      shape: { type: "sphere", radius },
      at: where,
      material,
      color: colors.bar,
      weight: { type: "drawing" },
    },
  });
  /** A slanted grip, taken from the `-Z` side, whose `+X` runs along it toward `+X`. */
  const grip = (
    side: 1 | -1,
    near: Measure,
    length: Measure,
    slope: 1 | -1,
  ): IStandingBodies.ISite => ({
    at: at(across(side, MEASURE.plus(near, MEASURE.times(0.5, length))), MEASURE.times(0.5, low)),
    turn: { out: [0, 0, -1], along: [length, MEASURE.times(MEASURE.times(side, slope), camber), 0] },
    surface: {
      type: "span",
      length: slant(length),
      radius,
    },
    holds: { turnX: { type: "open" } },
  });
  const half = (name: "left" | "right", side: 1 | -1) => ({
    solids: {
      ...rod(`inner-${name}`, at(across(side, first)), slant(inner),
        { out: [across(side, inner), low, 0], along: [low, MEASURE.times(-side, inner), 0] }),
      ...rod(`outer-${name}`, at(across(side, second), low), slant(outer),
        { out: [across(side, outer), camber, 0], along: [camber, MEASURE.times(-side, outer), 0] }),
      [`end-${name}`]: weldedRod(
        at(across(side, third)), at(MEASURE.times(MEASURE.times(0.5, side), between)), radius, material, colors.bar,
      ),
      ...bend(`bend-${name}-middle`, at(across(side, first))),
      ...bend(`bend-${name}-low`, at(across(side, second), low)),
      ...bend(`bend-${name}-end`, at(across(side, third))),
    },
    sites: {
      [`${name}InnerGrip`]: grip(side, first, inner, -1),
      [`${name}OuterGrip`]: grip(side, second, outer, 1),
    },
  });
  const [left, right] = [half("left", 1), half("right", -1)];
  return sleevedFrame(
    {
      solids: {
        ...rod("middle", at(across(-1, first)), middle, PART_FRAMES.Y_TO_POS_X),
        ...left.solids,
        ...right.solids,
      },
      sites: { ...left.sites, ...right.sites },
    },
    [
      ["leftInnerGrip", "rightInnerGrip"],
      ["leftOuterGrip", "rightOuterGrip"],
    ],
    {
      ...input,
      between,
      collar,
      loadable,
      sleeve,
      massKg,
      frameKg,
      sleeveColor: colors.sleeves,
    },
  );
}
