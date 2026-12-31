import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { GOLF_TEE_REFERENCE } from "../sport-implements/GOLF_TEE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

/** The shank's hollow curve into the cup: shares of the flare's height and of its swell. */
const HOLLOW: readonly (readonly [up: number, out: number])[] = [
  [0, 0],
  [0.35, 0.1],
  [0.6, 0.28],
  [0.8, 0.58],
  [1, 1],
];

/**
 * A stem from the turf that flares to a level cup with a low lip round it, and the spike below
 * the turf where the author states one.
 */
export function declareGolfTeePart(
  input: AutoMovieArchetypeGolfTee.IPartParams = {},
): IAutoMoviePartAssembly {
  const { stem, head, seat, lip, lipWidth, flare, point } = {
    ...GOLF_TEE_REFERENCE,
    ...input,
  };
  const { height = 0.015, buried, densityKgPerM3 = 600, material = "wood" } = input;
  const root: Measure = MEASURE.less(height, flare);
  // The flare runs on a straight way from the stem to the edge of the lip.
  const swell: Measure = MEASURE.times(MEASURE.less(head, stem), MEASURE.over(flare, MEASURE.plus(flare, lip)));
  const brim: Measure = MEASURE.plus(stem, swell);
  const wood = {
    material,
    color: input.color ?? SPORT_COLORS.golfTee.tee,
    weight: { type: "density", kgPerM3: densityKgPerM3 },
  } as const;
  const cup: IStandingBodies.ISite = {
    at: [0, height, 0],
    surface: { type: "round", radius: seat },
    holds: { turnY: { type: "open" } },
  };
  return declareStandingBodies({
    base: "tee",
    bodies: {
      tee: {
        solids: {
          tee: {
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: stem },
                { y: root, outer: stem },
                { y: height, outer: brim },
              ],
            },
            ...wood,
            drawing: AutoMovieArchetypeSketch.revolve<string>([
              { x: stem, y: 0 },
              ...HOLLOW.map(([up, out]) => ({
                x: MEASURE.plus(stem, MEASURE.times(out, swell)),
                y: MEASURE.plus(root, MEASURE.times(up, flare)),
              })),
            ]),
          },
          lip: {
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: brim, inner: seat },
                { y: lip, outer: head, inner: MEASURE.less(head, lipWidth) },
              ],
            },
            at: [0, height, 0],
            ...wood,
          },
          ...(buried !== undefined
            ? {
                spike: {
                  shape: roundRod(buried, point, stem),
                  at: [0, MEASURE.times(-1, buried), 0],
                  ...wood,
                } satisfies IStandingBodies.IWeighed,
              }
            : {}),
        },
        sites: { seat: cup, mount: cup },
      },
    },
  });
}
