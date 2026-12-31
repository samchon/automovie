import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import type { IBallTraits } from "./IBallTraits";

/**
 * A ball or a flat disc that rests on the floor over the origin.
 *
 * An oval ball lies with its long axis along `X`. A hand or two close on it at `grip` in its
 * middle, `top` is its highest point and `edge` the side of a disc toward `+Z`.
 */
export function declareRestingBall(input: IBallTraits & {
  readonly shape: "sphere" | "oval" | "disc";
  readonly diameter: IStandingBodies.Measure;

  /** An oval ball's along `X` or a disc's thickness; a sphere has none. */
  readonly length?: IStandingBodies.Measure;
  readonly massKg: IStandingBodies.Measure;
  readonly material: string;

  /** Whether it is a skin round air; solid all through when absent. */
  readonly hollow?: boolean;

  /** How the ball yields under a load; rigid when absent. */
  readonly yields?: IStandingBodies.ISolid["yields"];

  /** Sites of one family, beside the shared ones or in place of them. */
  readonly sites?: IStandingBodies.IBody["sites"];
  readonly rig?: IStandingBodies["rig"];
}): IAutoMoviePartAssembly {
  const { shape, diameter, length = diameter, material, restitution, rolling } = input;
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const half: IStandingBodies.Measure = MEASURE.times(0.5, length);
  const middle: IStandingBodies.Measure = shape === "disc" ? half : radius;
  const solid: Pick<IStandingBodies.ISolid, "shape" | "at"> =
    shape === "disc"
      ? { shape: roundRod(length, radius) }
      : {
          shape: shape === "sphere"
            ? { type: "sphere", radius }
            : { type: "ellipsoid", radii: { x: half, y: radius, z: radius } },
          at: [0, radius, 0],
        };
  const answers: boolean = restitution !== undefined || rolling !== undefined;
  return declareStandingBodies({
    base: "ball",
    bodies: {
      ball: {
        solids: {
          ball: {
            ...solid,
            material,
            color: input.color,
            hollow: input.hollow === true ? (input.wall ?? true) : undefined,
            weight: { type: "measured", kg: input.massKg },
            ...(input.yields !== undefined ? { yields: input.yields } : {}),
            drawing: input.drawing,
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
          top: { at: [0, MEASURE.times(2, middle), 0], surface: { type: "point" } },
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
    ...(answers || input.rig !== undefined
      ? {
          rig: {
            ...input.rig,
            ...(answers
              ? {
                  materials: [{
                    id: material,
                    ...(restitution !== undefined ? { restitution } : {}),
                    ...(rolling !== undefined ? { rolling } : {}),
                  }],
                }
              : {}),
          },
        }
      : {}),
  });
}
