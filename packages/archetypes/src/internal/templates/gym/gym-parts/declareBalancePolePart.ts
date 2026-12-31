import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBalancePole } from "../../../../templates/gym/AutoMovieArchetypeBalancePole";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { BALANCE_COLORS } from "../balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../balance-apparatus/BALANCE_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A long rod along `X` with its middle at the origin and a grip for each hand.
 *
 * With a `drop` it runs level between the hands and falls away from each by the square of the
 * distance to its end. It keeps that shape however it is moved.
 */
export function declareBalancePolePart({
  length = 6,
  grip = 0.6,
  hand = 0.12,
  diameter = 0.03,
  drop,
  massKg = 8,
  material = "wood",
  color = BALANCE_COLORS.balancePole.pole,
}: AutoMovieArchetypeBalancePole.IPartParams = {}): IAutoMoviePartAssembly {
  const radius: Measure = MEASURE.times(0.5, diameter);
  const hold = (side: 1 | -1): IStandingBodies.ISite => ({
    at: [MEASURE.times(MEASURE.times(0.5, side), grip), 0, 0],
    surface: { type: "span", length: hand, radius },
    holds: { turnX: { type: "open" } },
  });
  const level = (side: 1 | -1) => ({ x: MEASURE.times(MEASURE.times(0.5, side), grip), y: 0, z: 0 });
  const bow = (fall: Measure) => ({
    // Each side leaves its hand level, so its middle stands a quarter of the drop over the
    // straight way.
    falls: { bow: { x: 0, y: MEASURE.times(0.25, fall) } },
    end: (side: 1 | -1) => ({ x: MEASURE.times(MEASURE.times(0.5, side), length), y: MEASURE.times(-1, fall), z: 0 }),
  });
  const pole: Pick<IStandingBodies.ISolid, "shape" | "at" | "turn" | "drawing"> =
    drop === undefined
      ? {
          shape: roundRod(length, radius),
          at: [MEASURE.times(-0.5, length), 0, 0],
          turn: PART_FRAMES.Y_TO_POS_X_ROLL,
          drawing: dressOf(BALANCE_DRESSES.balancePole, "pole"),
        }
      : {
          shape: {
            type: "path",
            radius,
            points: [
              bow(drop).end(-1),
              bow(drop).falls,
              level(-1),
              level(1),
              bow(drop).falls,
              bow(drop).end(1),
            ],
          },
        };
  return declareStandingBodies({
    base: "pole",
    bodies: {
      pole: {
        solids: {
          pole: { ...pole, material, color, weight: { type: "measured", kg: massKg } },
        },
        sites: { leftGrip: hold(1), rightGrip: hold(-1) },
      },
    },
    rig: { symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])] },
  });
}
