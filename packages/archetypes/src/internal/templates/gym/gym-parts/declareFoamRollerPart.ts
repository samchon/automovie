import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFoamRoller } from "../../../../templates/gym/AutoMovieArchetypeFoamRoller";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { FOAM_ROLLER_COLOR } from "../strength-equipment/FOAM_ROLLER_COLOR";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";

/** A roller that lies along `X` on the floor over the origin, solid or with a bore. */
export function declareFoamRollerPart({
  length = 0.4572,
  diameter = 0.1524,
  bore,
  massKg = 0.374,
  material = "foam",
  color = FOAM_ROLLER_COLOR,
  pressed,
}: AutoMovieArchetypeFoamRoller.IPartParams = {}): IAutoMoviePartAssembly {
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const palm = (side: 1 | -1): IStandingBodies.ISite => ({
    at: [MEASURE.times(MEASURE.times(0.25, side), length), radius, 0],
    surface: { type: "span", length: MEASURE.times(0.5, length), radius },
    holds: { turnX: { type: "open" } },
  });
  return declareStandingBodies({
    base: "roller",
    bodies: {
      roller: {
        solids: {
          roller: {
            shape: roundRod(
              length,
              radius,
              radius,
              bore !== undefined ? MEASURE.times(0.5, bore) : undefined,
            ),
            at: [MEASURE.times(-0.5, length), radius, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            material,
            color,
            weight: { type: "measured", kg: massKg },
            drawing: dressOf(STRENGTH_DRESSES.foamRoller, "roller"),
          },
        },
        sites: {
          top: {
            at: [0, diameter, 0],
            surface: { type: "rectangle", width: length, depth: radius },
          },
          leftGrip: palm(1),
          rightGrip: palm(-1),
        },
      },
    },
    rig: {
      symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])],
      ...(pressed !== undefined ? { materials: [{ id: material, pressed }] } : {}),
    },
  });
}
