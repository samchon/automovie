import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";
import { ICE_HOCKEY_STICK_BANDS } from "../sport-implements/ICE_HOCKEY_STICK_BANDS";
import { ICE_HOCKEY_STICK_REFERENCE } from "../sport-implements/ICE_HOCKEY_STICK_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";
import { facingAhead } from "./facingAhead";

type Measure = IStandingBodies.Measure;

/** Both sides of a middle. */
const SIDES = [-1, 1] as const;

/**
 * A blade flat on the ice that curves ahead to its toe, a heel moulded from the end of the
 * blade into the foot of the shaft, and a rectangular shaft that leans away from the toe by
 * the stick's lie.
 */
export function declareIceHockeyStickPart(
  input: AutoMovieArchetypeIceHockeyStick.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length, reach, width, depth, curve, lie, neck,
    head = publishedSize(ICE_HOCKEY_STICK_BANDS.head!),
    bladeThickness = 0.015,
    massKg = 0.4,
  } = { ...ICE_HOCKEY_STICK_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.iceHockeyStick, ...input.colors };
  // The toe points away from the player, who stands on the heel's side.
  const toe: 1 | -1 = input.hand === "right" ? -1 : 1;
  const lean: Measure = M.times(toe, M.less(lie, 90));
  const half: Measure = M.times(0.5, head);
  const thin: Measure = M.times(0.5, bladeThickness);
  const shaft: Measure = M.less(length, neck);
  const middle: Measure = M.plus(neck, M.times(0.5, shaft));
  /** A point over the shaft's own middle line, across it and up it from the heel. */
  const leaning = (across: Measure, up: Measure, z: Measure): IStandingBodies.Point => [
    M.less(M.times(across, M.cosine(lean)), M.times(up, M.sine(lean))),
    M.plus(M.times(across, M.sine(lean)), M.times(up, M.cosine(lean))),
    z,
  ];
  const stick = { material: "composite", weight: { type: "allocated" } } as const;
  return declareStandingBodies({
    base: "stick",
    bodies: {
      stick: {
        solids: {
          blade: {
            ...stick,
            color: colors.blade,
            shape: { type: "bar", length: reach, bend: curve, width: head, depth: bladeThickness },
            at: [0, half, 0],
            // The bar runs out to the toe on its edge and bends toward the face.
            turn: [Math.SQRT1_2, toe * Math.SQRT1_2, 0, 0],
          },
          shaft: {
            ...stick,
            color: colors.shaft,
            shape: { type: "box", width, height: shaft, depth },
            origin: [0, M.times(-1, middle), 0],
            turn: turnedFrame("z", lean),
            drawing: dressOf(SPORT_DRESSES.iceHockeyStick, "shaft"),
          },
          heel: {
            ...stick,
            color: colors.blade,
            shape: {
              type: "convex",
              // It starts inside the blade.
              points: SIDES.flatMap((across) =>
                SIDES.flatMap((front): readonly IStandingBodies.Point[] => [
                  ...[0, toe].map((inside): IStandingBodies.Point => [
                    M.times(inside, bladeThickness),
                    M.plus(half, M.times(across, half)),
                    M.times(front, thin),
                  ]),
                  leaning(M.times(0.5 * across, width), neck, M.times(0.5 * front, depth)),
                ]),
              ).map(([x, y, z]) => ({ x, y, z })),
            },
          },
        },
        sites: {
          grip: {
            at: leaning(0, middle, 0),
            turn: facingAhead(M.plus(90, lean)),
            surface: { type: "span", length: shaft, radius: M.times(0.5, depth) },
          },
          blade: {
            // Half way to the toe the curve has gone a quarter of its way ahead.
            at: [M.times(0.5 * toe, reach), half, M.plus(M.times(0.25, curve), thin)],
            turn: facingAhead(toe > 0 ? 0 : 180),
            surface: { type: "rectangle", width: reach, depth: head },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
