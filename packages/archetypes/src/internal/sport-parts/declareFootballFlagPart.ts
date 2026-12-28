import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

const { INCH } = AutoMovieArchetypeUnits;

/**
 * One flag of a flag football belt hanging down along `-Y` from `mount` at `base`, divided into
 * hinged strips (`fold1..N-1`).
 */
export function declareFootballFlagPart(
  input: AutoMovieArchetypeFootballFlag.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: Measure = input.length ?? 15.5 * INCH;
  const width: Measure = input.width ?? 1.9 * INCH;
  const thickness: Measure = input.thickness ?? 0.06 * INCH;
  const fold: Measure = input.fold ?? 80;
  const lengths: number = Math.max(1, input.lengths ?? 5);
  const massKg: Measure = input.massKg ?? 0.02;
  const colors = { ...SPORT_COLORS.footballFlag, ...input.colors };

  const segHeight: Measure = M.times(1 / lengths, length);
  const middleIdx: number = Math.floor(lengths / 2);
  const negFold: Measure = M.times(-1, fold);

  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};

  for (let i: number = 0; i < lengths; i += 1) {
    const name: string = `strip${i + 1}`;
    const topY: Measure = M.times(-i, segHeight);
    const midY: Measure = M.times(-(i + 0.5), segHeight);
    const bottomY: Measure = M.times(-(i + 1), segHeight);
    const sites: Record<string, IStandingBodies.ISite> = {};
    if (i === 0) {
      sites["mount"] = { at: [0, 0, 0], surface: { type: "point" } };
    }
    if (i === middleIdx) {
      sites["grip"] = {
        at: [0, lengths % 2 === 0 ? topY : midY, 0],
        surface: { type: "span", length: segHeight, radius: M.times(0.5, thickness) },
      };
    }
    if (i === lengths - 1) {
      sites["tip"] = {
        at: [0, bottomY, 0],
        turn: PART_FRAMES.Y_TO_NEG_Y,
        surface: { type: "point" },
      };
    }
    bodies[name] = {
      solids: {
        strip: {
          material: "fabric",
          color: colors.flag,
          weight: { type: "allocated" },
          shape: { type: "box", width, height: segHeight, depth: thickness },
          at: [0, midY, 0],
          drawing: APPARATUS_DRESSES.sheetZ,
        },
      },
      sites,
    };
    if (i > 0) {
      joints[`fold${i}`] = {
        type: "hinge",
        parent: `strip${i}`,
        child: name,
        at: [0, topY, 0],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [negFold, fold],
      };
    }
  }

  return declareStandingBodies({
    base: "strip1",
    bodies,
    joints,
    totalKg: massKg,
  });
}
