import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { JAVELIN_BANDS } from "../sport-implements/JAVELIN_BANDS";
import { JAVELIN_REFERENCE } from "../sport-implements/JAVELIN_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * How far from either end the rule gauges the taper, metres.
 *
 * @reference [World Athletics Competition and Technical Rules (2020)](https://athletics.lv/file/download/61151):
 *   Technical Rules 38.7 to 38.13 javelin specifications.
 */
const GAUGE: number = 0.15;

/**
 * What the metal head, the shaft up to the grip and the tail behind it take of the weight,
 * estimated. With them a javelin of either category balances within the rule's range, near
 * the middle of its grip.
 */
const SHARES = { head: 0.2, shaft: 0.37, tail: 0.43 } as const;

/**
 * A shaft standing on its point, with a cord grip where it is thickest. From there it tapers
 * through the rule's gauges to a metal head and to the tail.
 */
export function declareJavelinPart(
  input: AutoMovieArchetypeJavelin.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeJavelin.Kind = input.kind ?? "men";
  const rule = JAVELIN_BANDS[kind];
  const colors = { ...SPORT_COLORS.javelin, ...input.colors };
  const shape = { ...JAVELIN_REFERENCE[kind], ...input };
  const length: Measure = input.length ?? bandMiddle(rule.length!);
  const balance: Measure = input.balance ?? bandMiddle(rule.balance!);
  const thick: Measure = MEASURE.times(0.5, input.diameter ?? bandMiddle(rule.diameter!));
  const cord: Measure = MEASURE.plus(thick, input.cordThickness ?? 0.003);
  const material: string = input.material ?? "composite";
  const { headLength, cordWidth } = shape;
  /** Radius where the shaft keeps this share of its thickest diameter. */
  const share = (of: "nose" | "headEnd" | "front" | "rear" | "tail"): Measure =>
    MEASURE.times(shape[of], thick);
  return declareStandingBodies({
    base: "javelin",
    bodies: {
      javelin: {
        solids: {
          head: {
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: MEASURE.times(0.5, shape.tip) },
                { y: GAUGE, outer: share("nose") },
                { y: headLength, outer: share("headEnd") },
              ],
            },
            material: "steel",
            color: colors.head,
            share: SHARES.head,
          },
          shaft: {
            shape: {
              type: "tube",
              stations: [
                { y: headLength, outer: share("headEnd") },
                { y: MEASURE.times(0.5, balance), outer: share("front") },
                { y: balance, outer: thick },
              ],
            },
            material,
            color: colors.shaft,
            share: SHARES.shaft,
          },
          tail: {
            shape: {
              type: "tube",
              stations: [
                { y: balance, outer: thick },
                { y: MEASURE.times(0.5, MEASURE.plus(balance, length)), outer: share("rear") },
                { y: MEASURE.less(length, GAUGE), outer: share("tail") },
                { y: length, outer: MEASURE.times(0.5, shape.end) },
              ],
            },
            material,
            color: colors.shaft,
            share: SHARES.tail,
          },
          cord: {
            shape: roundRod(cordWidth, cord),
            at: [0, MEASURE.less(balance, MEASURE.times(0.5, cordWidth)), 0],
            material: "fabric",
            color: colors.cord,
            weight: { type: "drawing" },
            drawing: dressOf(SPORT_DRESSES.javelin, "cord"),
          },
        },
        sites: {
          grip: {
            at: [0, balance, 0],
            turn: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
            surface: { type: "span", length: cordWidth, radius: cord },
            holds: { turnX: { type: "open" } },
          },
          tip: { turn: PART_FRAMES.Y_TO_NEG_Y, surface: { type: "point" } },
        },
      },
    },
    totalKg: input.massKg ?? shape.mass,
  });
}
