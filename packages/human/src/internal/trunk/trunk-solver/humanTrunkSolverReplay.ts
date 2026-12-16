import type {
  IAutoMovieHumanShoulderOutline,
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieHumanTrunkKeys,
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkSolution,
  IAutoMovieHumanTrunkSolver,
  IAutoMovieHumanTrunkState,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { AutoMovieHumanShoulderDatum } from "../../../generation/arm/shoulder/AutoMovieHumanShoulderDatum";
import { humanShoulderCapCreate } from "../../arm/shoulder-cap/humanShoulderCapCreate";
import { humanShoulderDatumCreate } from "../../arm/shoulder-datum/humanShoulderDatumCreate";
import { humanShoulderLineCreate } from "../../arm/shoulder-line/humanShoulderLineCreate";
import { humanTrunkFeaturesAll } from "../trunk-features/humanTrunkFeaturesAll";
import { humanTrunkKeysColumn } from "../trunk-keys/humanTrunkKeysColumn";
import { humanTrunkKeysHeights } from "../trunk-keys/humanTrunkKeysHeights";
import { humanTrunkKeysSites } from "../trunk-keys/humanTrunkKeysSites";
import { humanTrunkPathsPoint } from "../trunk-paths/humanTrunkPathsPoint";
import { humanTrunkSolverContext } from "./humanTrunkSolverContext";
import { humanTrunkSolverRingPitch } from "./humanTrunkSolverRingPitch";

/**
 * The pieces of a solved state, without solving again: what a saved state
 * costs to read back.
 *
 * @param fixed The inputs, crotch height and neck chain.
 * @param st The solved state of `converge`.
 * @returns The column, landmarks, reliefs and shoulder pieces.
 */
export function humanTrunkSolverReplay(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkSolution {
  return solution(humanTrunkSolverContext(fixed), st);
}

/**
 * The solved trunk's published pieces.
 * Parameter ctx: The context.
 * Parameter st: The solved state.
 * Returns: The solution.
 */
function solution(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkSolution {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  const col: IAutoMovieHumanTrunkColumn.IColumn =
    humanTrunkKeysColumn(ctx, st);
  const h: IAutoMovieHumanTrunkKeys.Heights = humanTrunkKeysHeights(ctx, st);
  const where: IAutoMovieHumanTrunkFeatures.ISites =
    humanTrunkKeysSites(ctx, st, col);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  let bustSeat: number = inputs.bustSpan / 2;
  const reliefs: IAutoMovieLoftRelief[] = humanTrunkFeaturesAll(
    col,
    where,
    diagnostics,
    (z: number): void => {
      bustSeat = z;
    },
  );
  const {
    shoulder,
    glenohumeral,
  }: ReturnType<typeof AutoMovieHumanShoulderDatum.create> =
    humanShoulderDatumCreate(
      inputs,
      ctx.fixed.stature,
      ctx.seat.side,
      st.shoulderZ,
    );
  const line: IAutoMovieHumanShoulderOutline =
    humanShoulderLineCreate(
      { y: ctx.shoulderY, z: st.shoulderZ },
      ctx.seat.lateral,
    );
  const radius: number = inputs.bicep / (2 * Math.PI);
  const cap: IAutoMovieHumanShoulderOutline =
    humanShoulderCapCreate(line.at(ctx.shoulderY), ctx.shoulderY, {
      humerus: inputs.humerus,
      y: glenohumeral[1],
      z: glenohumeral[2],
      radius,
    });
  const bustS: IAutoMovieHumanTrunkSection = col.at(h.bust);
  const bustPoint: [number, number, number] =
    humanTrunkPathsPoint(
      bustS,
      reliefs,
      bustSeat,
      "front",
    );

  return {
    column: col,
    reliefs,
    diagnostics,
    sites: where,
    seat: ctx.seat,
    neck: ctx.fixed.neck ?? null,
    rawNeck: ctx.fixed.rawNeck,
    line,
    oval: { glenohumeral, radius, cap, humerus: inputs.humerus },
    pitch: humanTrunkSolverRingPitch(inputs.hip / (2 * Math.PI)),
    landmarks: {
      crotch: ctx.fixed.crotch,
      cervicale: ctx.cervicale[1],
      buttock: ctx.buttock,
      iliocristale: ctx.iliocristale,
      omphalion: ctx.omphalion,
      waist: h.waist,
      fold: h.fold,
      bust: h.bust,
      axilla: ctx.axilla,
      shoulder,
      glenohumeral,
      bustPoint,
      axis: Array.from(
        { length: 65 },
        (_: unknown, i: number): [number, number] => {
          const y: number =
            ctx.fixed.crotch + (i / 64) * (ctx.seat.y - ctx.fixed.crotch);
          const s: IAutoMovieHumanTrunkSection = col.at(y);

          return [y, (s.front + s.back) / 2];
        },
      ),
    },
  };
}
