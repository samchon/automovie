import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTrapBar } from "../../../../templates/gym/AutoMovieArchetypeTrapBar";
import { MEASURE } from "../authored-measures/MEASURE";
import { quotient } from "../authored-measures/quotient";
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
 * A hexagon to stand in, in the plane of its sleeves, with a handle across it at each hand.
 *
 * A handle runs from one slanted side to the other, so its length follows from where it
 * stands. Raised handles stand over the low ones on a riser at either end.
 */
export function declareTrapBarPart(
  input: AutoMovieArchetypeTrapBar.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    between = 1.3843,
    collar = 0.0254,
    loadable = 0.4064,
    sleeve = 0.0485,
    massKg = 27.2,
    // What solid steel of these sizes leaves the frame of the whole.
    frameKg = 21.7,
    width = 0.7239,
    flat = 0.5,
    tube = 0.038,
    spacing = 0.635,
    handleDiameter = 0.034,
    raise = 0.1,
    material = "steel",
  } = input;
  const colors = { ...STRENGTH_COLORS.trapBar, ...input.colors };
  const [thick, thin]: Measure[] = [MEASURE.times(0.5, tube), MEASURE.times(0.5, handleDiameter)];
  const deep: Measure = MEASURE.times(0.5, width);
  /** Half the length of a handle. */
  const reach: Measure = MEASURE.times(
    deep,
    quotient(MEASURE.less(between, spacing), MEASURE.less(between, flat)),
  );
  const rod = (
    name: string,
    from: IStandingBodies.Point,
    to: IStandingBodies.Point,
    radius: Measure,
  ): Record<string, IStandingBodies.Solid> => ({
    [name]: {
      ...weldedRod(from, to, radius, material, colors.frame),
      drawing: dressOf(STRENGTH_DRESSES.trapBar, name),
    },
  });
  const grip = (x: Measure, y: Measure, side: 1 | -1): IStandingBodies.ISite => ({
    at: [x, y, 0],
    turn: side > 0 ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
    surface: { type: "span", length: MEASURE.times(2, reach), radius: thin! },
    holds: { turnX: { type: "open" } },
  });
  const half = (name: "left" | "right", side: 1 | -1) => {
    const x: Measure = MEASURE.times(MEASURE.times(0.5, side), spacing);
    const corner: Measure = MEASURE.times(MEASURE.times(0.5, side), flat);
    const point: IStandingBodies.Point = [MEASURE.times(MEASURE.times(0.5, side), between), 0, 0];
    const back: Measure = MEASURE.times(-1, reach);
    const levels = [
      ["handle", `${name}Grip`, 0],
      ...(raise === false ? [] : [["high", `${name}HighGrip`, raise] as const]),
    ] as const;
    return {
      solids: {
        ...rod(`frame-front-${name}`, [corner, 0, deep], point, thick!),
        ...rod(`frame-rear-${name}`, [corner, 0, MEASURE.times(-1, deep)], point, thick!),
        ...Object.assign(
          {},
          ...levels.map(([kind, , y]): Record<string, IStandingBodies.Solid> => ({
            [`${kind}-${name}`]: {
              material,
              color: colors.frame,
              weight: { type: "allocated" },
              shape: roundRod(MEASURE.times(2, reach), thin!),
              at: [x, y, back],
              turn: PART_FRAMES.Y_TO_POS_Z,
              drawing: dressOf(STRENGTH_DRESSES.trapBar, `${kind}-${name}`),
            },
          })),
        ),
        ...(raise === false
          ? {}
          : {
              ...rod(`riser-${name}-front`, [x, 0, reach], [x, raise, reach], thin!),
              ...rod(`riser-${name}-rear`, [x, 0, back], [x, raise, back], thin!),
            }),
      },
      sites: Object.fromEntries(
        levels.map(([, id, y]) => [id, grip(x, y, side)]),
      ),
    };
  };
  const [left, right] = [half("left", 1), half("right", -1)];
  const side = (name: string, z: Measure): Record<string, IStandingBodies.Solid> =>
    rod(name, [MEASURE.times(-0.5, flat), 0, z], [MEASURE.times(0.5, flat), 0, z], thick!);
  return sleevedFrame(
    {
      solids: {
        ...side("frame-front", deep),
        ...side("frame-rear", MEASURE.times(-1, deep)),
        ...left.solids,
        ...right.solids,
      },
      sites: { ...left.sites, ...right.sites },
    },
    [
      ["leftGrip", "rightGrip"],
      ...(raise === false ? [] : [["leftHighGrip", "rightHighGrip"] as const]),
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
