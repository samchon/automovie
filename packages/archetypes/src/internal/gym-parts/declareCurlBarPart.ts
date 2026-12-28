import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCurlBar } from "../../models/gym/AutoMovieArchetypeCurlBar";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { composedTurn } from "../part-templates/composedTurn";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { turnedFrame } from "../part-templates/turnedFrame";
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
  const radius: Measure = M.times(0.5, diameter);
  const first: Measure = M.times(0.5, middle);
  const second: Measure = M.plus(first, inner);
  const third: Measure = M.plus(second, outer);
  const at = (x: Measure, y: Measure = 0): IStandingBodies.Point => [x, y, 0];
  const across = (side: 1 | -1, x: Measure): Measure => M.times(side, x);
  const low: Measure = M.times(-1, camber);
  const rod = (
    name: string,
    from: IStandingBodies.Point,
    to: IStandingBodies.Point,
  ): Record<string, IStandingBodies.Solid> => ({
    [name]: {
      ...weldedRod(from, to, radius, material, colors.bar),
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
    at: at(across(side, M.plus(near, M.times(0.5, length))), M.times(0.5, low)),
    turn: composedTurn(
      turnedFrame("z", M.times(side * slope, M.arctangent(M.over(camber, length)))),
      PART_FRAMES.Y_TO_NEG_Z,
    ),
    surface: {
      type: "span",
      length: M.root(M.plus(M.times(length, length), M.times(camber, camber))),
      radius,
    },
    holds: { turnX: { type: "open" } },
  });
  const half = (name: "left" | "right", side: 1 | -1) => ({
    solids: {
      ...rod(`inner-${name}`, at(across(side, first)), at(across(side, second), low)),
      ...rod(`outer-${name}`, at(across(side, second), low), at(across(side, third))),
      ...rod(
        `end-${name}`,
        at(across(side, third)),
        at(M.times(0.5 * side, between)),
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
        ...rod("middle", at(across(-1, first)), at(first)),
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
