import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLandmine } from "../../../../templates/gym/AutoMovieArchetypeLandmine";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A tube on a pivot over a floor plate, which takes one end of a bar.
 *
 * The tube swings about the upright post, rises about a level pin and lets the bar turn about
 * its own axis. The bar runs out of it toward `-Z`.
 */
export function declareLandminePart({
  plate = 0.3,
  plateThickness = 0.01,
  pivot = 0.09,
  stem = 0.03,
  arm = 0.06,
  bore = 0.0508,
  outer = 0.06,
  depth = 0.254,
  swing = 80,
  raise = 90,
  lower = 5,
  massKg = 4.08,
  material = "steel",
  ...input
}: AutoMovieArchetypeLandmine.IPartParams = {}): IAutoMoviePartAssembly {
  const colors = { ...STRENGTH_COLORS.landmine, ...input.colors };
  const thin: Measure = MEASURE.times(0.5, stem);
  const radius: Measure = MEASURE.times(0.5, bore);
  const pin: IStandingBodies.Point = [0, pivot, 0];
  const closed: IStandingBodies.Point = [0, pivot, MEASURE.times(-1, arm)];
  const piece = (
    name: string,
    color: AutoMovieArchetypeLandmine.Colored,
    place: Pick<IStandingBodies.ISolid, "shape" | "at" | "turn">,
  ): IStandingBodies.IWeighed => ({
    ...place,
    material,
    color: colors[color],
    weight: { type: "allocated" },
    drawing: dressOf(STRENGTH_DRESSES.landmine, name),
  });
  return declareStandingBodies({
    base: "stand",
    bodies: {
      stand: {
        solids: {
          plate: piece("plate", "base", {
            shape: { type: "box", width: plate, height: plateThickness, depth: plate },
            at: [0, MEASURE.times(0.5, plateThickness), 0],
          }),
          post: piece("post", "base", {
            shape: roundRod(MEASURE.less(pivot, plateThickness), thin),
            at: [0, plateThickness, 0],
          }),
        },
      },
      yoke: {},
      holder: {
        solids: {
          arm: piece("arm", "arm", {
            shape: roundRod(arm, thin),
            at: pin,
            turn: PART_FRAMES.Y_TO_NEG_Z,
          }),
          tube: piece("tube", "arm", {
            shape: roundRod(depth, MEASURE.times(0.5, outer), undefined, radius),
            at: closed,
            turn: PART_FRAMES.Y_TO_NEG_Z,
          }),
        },
      },
      bar: {
        sites: {
          // The tube's closed end, met by the end of a bar that runs out of it.
          sleeve: {
            at: closed,
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: { type: "round", radius },
          },
        },
      },
    },
    joints: {
      swing: {
        type: "hinge", parent: "stand", child: "yoke", at: pin, range: [MEASURE.times(-1, swing), swing],
      },
      lift: {
        // A positive turn raises the far end of the bar.
        type: "hinge", parent: "yoke", child: "holder",
        at: pin, turn: PART_FRAMES.Y_TO_POS_X_ROLL, range: [MEASURE.times(-1, lower), raise],
      },
      spin: {
        type: "hinge", parent: "holder", child: "bar",
        at: closed, turn: PART_FRAMES.Y_TO_POS_Z, range: "endless",
      },
    },
    totalKg: massKg,
  });
}
