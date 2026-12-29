import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { bearingPoint } from "../part-templates/bearingPoint";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { leaningFrame } from "../part-templates/leaningFrame";
import { roundRod } from "../part-templates/roundRod";
import { GRASS_BANDS } from "../plant-geometry/GRASS_BANDS";
import { GRASS_COLORS } from "../plant-geometry/GRASS_COLORS";
import { GRASS_PROPORTIONS } from "../plant-geometry/GRASS_PROPORTIONS";
import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { kiteOutline } from "./kiteOutline";

/**
 * Blades that lean out from the crown's edge and culms that fan from inside it to the clump's
 * height and width, each on its own hinge at the ground.
 */
export function declareGrassPart(
  input: AutoMovieArchetypeGrass.IPartParams = {},
): IAutoMoviePartAssembly {
  const form: AutoMovieArchetypeGrass.IForm = {
    ...GRASS_PROPORTIONS,
    ...input.form,
  };
  const blades: number = builtCount(form.blades, 0);
  const culms: number = builtCount(form.culms, 0);
  const height = input.height ?? bandMiddle(GRASS_BANDS.height);
  const width = input.width ?? bandMiddle(GRASS_BANDS.width);
  const blade = input.blade ?? bandMiddle(GRASS_BANDS.blade);
  const bladeWidth = input.bladeWidth ?? bandMiddle(GRASS_BANDS.bladeWidth);
  const material: string = input.material ?? "plant";
  const colors = { ...GRASS_COLORS, ...input.colors };
  const crown = scaled(0.5 * form.crown, width);
  // A culm stands halfway out in the crown and ends over the edge of the clump.
  const foot = scaled(0.5, crown);
  const reach = difference(scaled(0.5, width), foot);
  const culm: IStandingBodies.Measure = {
    function: "sqrt",
    of: sum(
      { operator: "*", left: height, right: height },
      { operator: "*", left: reach, right: reach },
    ),
  };
  const fan: IStandingBodies.Measure = {
    function: "atan",
    of: quotient(reach, height),
  };

  const bodies: Record<string, IStandingBodies.IBody> = { ground: {} };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  const lean = (
    name: string,
    at: IStandingBodies.Point,
    body: IStandingBodies.IBody,
  ): void => {
    bodies[name] = body;
    joints[name] = {
      type: "hinge",
      parent: "ground",
      child: name,
      at,
      turn: PART_FRAMES.Y_TO_POS_X,
      range: [-90, 90],
    };
  };
  for (let k: number = 0; k < blades; ++k) {
    // The blades stand half a step round from the first culm's bearing.
    const bearing: number = (360 * k + 180) / blades;
    const at: IStandingBodies.Point = bearingPoint(bearing, crown, 0);
    const turn: IStandingBodies.Turn = leaningFrame(bearing, form.bladeLean);
    lean(`blade${k}`, at, {
      solids: {
        blade: {
          shape: {
            type: "box",
            width: bladeWidth,
            height: blade,
            depth: form.bladeThickness,
          },
          origin: [0, scaled(-0.5, blade), 0],
          at,
          turn,
          material,
          color: colors.blade,
          share: 1,
          drawing: kiteOutline(blade, bladeWidth, form.bladeThickness, 0),
        },
      },
    });
  }
  for (let k: number = 0; k < culms; ++k) {
    const bearing: number = form.culmBearing + (360 * k) / culms;
    const at: IStandingBodies.Point = bearingPoint(bearing, foot, 0);
    const turn: IStandingBodies.Turn = leaningFrame(bearing, fan);
    const bare = scaled(1 - form.raceme, culm);
    lean(`culm${k}`, at, {
      solids: {
        culm: {
          shape: roundRod(bare, form.culmRadius),
          at,
          turn,
          material,
          color: colors.culm,
          share: 4,
          ...(k === 0 ? { drawing: input.drawing } : {}),
        },
        raceme: {
          shape: roundRod(scaled(form.raceme, culm), form.racemeRadius),
          origin: [0, scaled(-1, bare), 0],
          at,
          turn,
          material,
          color: colors.raceme,
          share: 2,
        },
      },
      ports: {
        [`culm${k}Tip`]: {
          at: bearingPoint(bearing, scaled(0.5, width), height),
        },
      },
    });
  }
  return declareStandingBodies({
    counts: {
      blades: { count: form.blades, least: 0, reason: "Each blade rises from the crown." },
      culms: { count: form.culms, least: 0, reason: "Each culm rises from the crown." },
    },
    base: "ground",
    bodies,
    joints,
    ...(blades + culms === 0 ? {} : { totalKg: input.massKg ?? bandMiddle(GRASS_BANDS.mass) }),
  });
}
