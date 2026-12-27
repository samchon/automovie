import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { bandMiddle } from "../../../internal/authored-measures/bandMiddle";
import { scaled } from "../../../internal/authored-measures/scaled";
import { ROCK_BANDS } from "../../../internal/rock-geometry/ROCK_BANDS";
import type { IStandingBodies } from "../../../internal/part-templates/IStandingBodies";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { declareStandingBodies } from "../../../internal/part-templates/declareStandingBodies";
import type { AutoMovieArchetypeRock } from "../AutoMovieArchetypeRock";

/** Height of an irregular stone as a share of its diameter, estimated. */
const FLATNESS: number = 0.7;

/** Flat sides round an irregular stone, estimated. */
const SIDES: number = 8;

/** Width of an irregular stone's foot and top as shares of its diameter, estimated. */
const FOOT: number = 0.8;
const TOP: number = 0.55;

/** One loose stone that stands on the ground and weighs what its density gives. */
export function declareRockPart(
  input: AutoMovieArchetypeRock.IPartParams = {},
): IAutoMoviePartAssembly {
  const bands = ROCK_BANDS[input.kind ?? "cobble"];
  const ball: boolean = input.form === "ball";
  const { breadth } = input;
  const diameter = input.diameter ?? bandMiddle(bands.diameter);
  const height = ball
    ? diameter
    : (input.height ?? scaled(FLATNESS, diameter));
  const radius = scaled(0.5, diameter);
  const middle = scaled(0.5, height);
  const slab: boolean = !ball && breadth !== undefined;
  const depth = breadth ?? diameter;
  const top: IStandingBodies.ISite["surface"] = ball
    ? { type: "point" }
    : slab
      ? { type: "rectangle", width: diameter, depth }
      : { type: "round", radius: scaled(TOP, radius) };
  return declareStandingBodies({
    base: "stone",
    bodies: {
      stone: {
        solids: {
          stone: {
            shape: ball
              ? { type: "sphere", radius }
              : slab
                ? { type: "box", width: diameter, height, depth }
                : {
                    type: "tube",
                    segments: SIDES,
                    stations: [
                      { y: scaled(-0.5, height), outer: scaled(FOOT, radius) },
                      { y: 0, outer: radius },
                      { y: middle, outer: scaled(TOP, radius) },
                    ],
                  },
            at: [0, middle, 0],
            material: input.material ?? "stone",
            weight: {
              type: "density",
              kgPerM3:
                input.densityKgPerM3 ?? scaled(1000, bandMiddle(bands.gravity)),
            },
            drawing: input.drawing,
          },
        },
        sites: {
          grip: {
            at: [0, middle, 0],
            turn: PART_FRAMES.Y_TO_NEG_X,
            surface: { type: "span", length: depth, radius },
          },
          top: { at: [0, height, 0], surface: top },
          side: {
            at: [0, middle, scaled(0.5, slab ? depth : diameter)],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: slab
              ? { type: "rectangle", width: diameter, depth: height }
              : { type: "point" },
          },
        },
      },
    },
  });
}
