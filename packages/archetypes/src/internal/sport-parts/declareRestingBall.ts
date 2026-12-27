import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";

/** Sine and cosine of 22.5 degrees. */
const [SINE, COSINE] = [
  Math.sqrt(2 - Math.SQRT2) / 2,
  Math.sqrt(2 + Math.SQRT2) / 2,
];

/** An ellipse from end to end: shares of half its length and of its greatest radius. */
const OVAL: readonly (readonly [along: number, across: number])[] = [
  [-1, 0],
  [-COSINE, SINE],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-SINE, COSINE],
  [0, 1],
  [SINE, COSINE],
  [Math.SQRT1_2, Math.SQRT1_2],
  [COSINE, SINE],
  [1, 0],
];

/**
 * A ball or a flat disc that rests on the floor over the origin.
 *
 * An oval ball lies with its long axis along `X`. A hand or two close on it at `grip` in its
 * middle, `top` is its highest point and `edge` the side of a disc toward `+Z`.
 */
export function declareRestingBall(input: {
  readonly shape: "sphere" | "oval" | "disc";
  readonly diameter: IStandingBodies.Measure;

  /** An oval ball's along `X` or a disc's thickness; a sphere has none. */
  readonly length?: IStandingBodies.Measure;
  readonly massKg: IStandingBodies.Measure;
  readonly material: string;
  readonly drawing?: IStandingBodies.ISolid["drawing"];

  /** Sites of one family, beside the shared ones or in place of them. */
  readonly sites?: IStandingBodies.IBody["sites"];
  readonly rig?: IStandingBodies["rig"];
}): IAutoMoviePartAssembly {
  const { shape, diameter, length = diameter, material, drawing } = input;
  const radius: IStandingBodies.Measure = M.times(0.5, diameter);
  const half: IStandingBodies.Measure = M.times(0.5, length);
  const middle: IStandingBodies.Measure = shape === "disc" ? half : radius;
  const solid: Pick<IStandingBodies.ISolid, "shape" | "at" | "turn"> =
    shape === "sphere"
      ? { shape: { type: "sphere", radius }, at: [0, radius, 0] }
      : shape === "disc"
        ? { shape: roundRod(length, radius) }
        : {
            shape: {
              type: "tube",
              stations: OVAL.map(([along, across]) => ({
                y: M.times(along, half),
                outer: M.times(across, radius),
              })),
            },
            at: [0, radius, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
          };
  return declareStandingBodies({
    base: "ball",
    bodies: {
      ball: {
        solids: {
          ball: {
            ...solid,
            material,
            weight: { type: "measured", kg: input.massKg },
            drawing,
          },
        },
        sites: {
          grip: shape === "disc"
            ? {
                at: [0, middle, 0],
                surface: { type: "round", radius, thickness: length },
                holds: { turnY: { type: "open" } },
              }
            : {
                at: [0, middle, 0],
                surface: { type: "span", length: diameter, radius },
                holds: { turnX: { type: "open" } },
              },
          top: { at: [0, M.times(2, middle), 0], surface: { type: "point" } },
          ...(shape === "disc"
            ? {
                edge: {
                  at: [0, middle, radius],
                  turn: PART_FRAMES.Y_TO_POS_Z,
                  surface: { type: "rectangle", width: diameter, depth: length },
                } satisfies IStandingBodies.ISite,
              }
            : {}),
          ...input.sites,
        },
      },
    },
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
  });
}
