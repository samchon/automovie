import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { DISCUS_BANDS } from "../sport-implements/DISCUS_BANDS";
import { DISCUS_REFERENCE } from "../sport-implements/DISCUS_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

/**
 * Half a side of an octagon round a circle of radius 1. The rim's round section is that
 * octagon, so it reaches the stated diameter and stands on neither face.
 */
const HALF_SIDE: number = Math.SQRT2 - 1;

/**
 * A disc lying flat on the floor, level across its middle and tapering straight from there to
 * a steel rim of a round section, whose inner half lies in the body.
 */
export function declareDiscusPart(
  input: AutoMovieArchetypeDiscus.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeDiscus.Kind = input.kind ?? "men";
  const rule = DISCUS_BANDS[kind];
  const colors = { ...SPORT_COLORS.discus, ...input.colors };
  const diameter: Measure = input.diameter ?? bandMiddle(rule.diameter!);
  const thickness: Measure = input.thickness ?? bandMiddle(rule.thickness!);
  const rim: Measure = input.rim ?? bandMiddle(rule.rim!);
  const flat: Measure = M.times(0.5, input.flat ?? bandMiddle(rule.flat!));
  const bar: Measure = M.times(0.5, rim);
  /** The middle of the rim's round section, from the axis and off the floor. */
  const seat: Measure = M.less(M.times(0.5, diameter), bar);
  const middle: Measure = M.times(0.5, thickness);
  const [under, over] = [M.less(middle, bar), M.plus(middle, bar)];
  return declareStandingBodies({
    base: "discus",
    bodies: {
      discus: {
        solids: {
          disc: {
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: flat },
                { y: under, outer: seat },
                { y: over, outer: seat },
                { y: thickness, outer: flat },
              ],
            },
            material: input.material ?? "composite",
            color: colors.disc,
            weight: { type: "allocated" },
            // A plate is let into the middle of each side, and the body is cut back beside
            // the metal rim.
            drawing: input.drawing ??
              Sketch.revolve<string>([
                { x: 0, y: M.times(0.04, thickness) },
                { x: M.times(0.7, flat), y: M.times(0.04, thickness) },
                { x: M.times(0.74, flat), y: 0 },
                { x: flat, y: 0 },
                { x: M.times(0.996, seat), y: under },
                { x: M.times(0.996, seat), y: over },
                { x: flat, y: thickness },
                { x: M.times(0.74, flat), y: thickness },
                { x: M.times(0.7, flat), y: M.times(0.96, thickness) },
                { x: 0, y: M.times(0.96, thickness) },
              ]),
          },
          rim: {
            shape: {
              type: "tube",
              stations: ([
                [-1, HALF_SIDE],
                [-HALF_SIDE, 1],
                [HALF_SIDE, 1],
                [1, HALF_SIDE],
              ] as const).map(([up, out]) => ({
                y: M.times(up, bar),
                inner: M.less(seat, M.times(out, bar)),
                outer: M.plus(seat, M.times(out, bar)),
              })),
            },
            at: [0, middle, 0],
            material: "steel",
            color: colors.rim,
            weight: { type: "density", kgPerM3: MATERIAL_DENSITIES.steel },
          },
        },
        sites: {
          grip: {
            at: [0, middle, 0],
            surface: {
              type: "round",
              radius: M.times(0.5, diameter),
              thickness,
            },
          },
          edge: {
            at: [0, over, seat],
            surface: {
              type: "span",
              length: input.hook ?? DISCUS_REFERENCE[kind].hook,
            },
          },
        },
      },
    },
    totalKg: input.massKg ?? DISCUS_REFERENCE[kind].mass,
  });
}
