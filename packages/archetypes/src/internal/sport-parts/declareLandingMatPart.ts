import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { LANDING_MAT_COLOR } from "../sport-implements/LANDING_MAT_COLOR";
import { LANDING_MAT_PADS } from "../sport-implements/LANDING_MAT_PADS";
import { LANDING_MAT_REFERENCE } from "../sport-implements/LANDING_MAT_REFERENCE";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A thick foam landing mat for high jump or pole vault, lying on `y = 0` with optional front
 * pads straddling a vaulting box.
 */
export function declareLandingMatPart(
  input: AutoMovieArchetypeLandingMat.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeLandingMat.Kind = input.kind ?? "highJump";
  const ref = LANDING_MAT_REFERENCE[kind];
  const length: Measure = input.length ?? ref.length;
  const width: Measure = input.width ?? ref.width;
  const height: Measure = input.height ?? ref.height;
  const padLength: Measure = input.padLength ?? LANDING_MAT_PADS.padLength;
  const boxGap: Measure = input.boxGap ?? LANDING_MAT_PADS.boxGap;
  const massKg: Measure = input.massKg ?? 450;
  const frontPads: boolean = input.frontPads === true;
  const color: string = input.color ?? LANDING_MAT_COLOR;

  const halfH: Measure = MEASURE.times(0.5, height);
  const bedZ: Measure = frontPads ? MEASURE.times(0.5, padLength) : 0;
  const yields =
    input.foam === undefined
      ? undefined
      : ({ type: "squeeze", ...input.foam } as const);
  const dress = yields === undefined ? dressOf(SPORT_DRESSES.landingMat, "bed") : undefined;

  const solids: Record<string, IStandingBodies.Solid> = {
    bed: {
      material: "composite",
      color,
      weight: { type: "allocated" },
      shape: { type: "box", width, height, depth: length },
      at: [0, halfH, bedZ],
      ...(dress !== undefined ? { drawing: dress } : {}),
      ...(yields !== undefined ? { yields } : {}),
    },
  };

  if (frontPads) {
    const padWidth: Measure = MEASURE.times(0.5, MEASURE.less(width, boxGap));
    const padX: Measure = MEASURE.times(0.25, MEASURE.plus(width, boxGap));
    const padZ: Measure = MEASURE.times(-0.5, length);
    solids["leftPad"] = {
      material: "composite",
      color,
      weight: { type: "allocated" },
      shape: { type: "box", width: padWidth, height, depth: padLength },
      at: [padX, halfH, padZ],
      ...(dress !== undefined ? { drawing: dress } : {}),
      ...(yields !== undefined ? { yields } : {}),
    };
    solids["rightPad"] = {
      material: "composite",
      color,
      weight: { type: "allocated" },
      shape: { type: "box", width: padWidth, height, depth: padLength },
      at: [MEASURE.times(-1, padX), halfH, padZ],
      ...(dress !== undefined ? { drawing: dress } : {}),
      ...(yields !== undefined ? { yields } : {}),
    };
  }

  return declareStandingBodies({
    base: "mat",
    bodies: {
      mat: {
        solids,
        sites: {
          top: {
            at: [0, height, bedZ],
            surface: { type: "rectangle", width, depth: length },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
