import type { IAutoMovieHumanShoulderOutline, IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkInputs, IAutoMovieHumanTrunkKeys, IAutoMovieHumanTrunkSection, IAutoMovieHumanTrunkSolution, IAutoMovieHumanTrunkSolver, IAutoMovieHumanTrunkState, IAutoMovieLoftContract, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanShoulderCap } from "../../../generation/AutoMovieHumanShoulderCap";
import { AutoMovieHumanShoulderDatum } from "../../../generation/AutoMovieHumanShoulderDatum";
import { AutoMovieHumanShoulderLine } from "../../../generation/AutoMovieHumanShoulderLine";
import { AutoMovieHumanTrunkFeatures } from "../../../generation/AutoMovieHumanTrunkFeatures";
import { AutoMovieHumanTrunkKeys } from "../../../generation/AutoMovieHumanTrunkKeys";
import { AutoMovieHumanTrunkPaths } from "../../../generation/AutoMovieHumanTrunkPaths";

import { context } from "./context";
import { ringPitch } from "./ringPitch";

export function replay(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkSolution {
  return solution(context(fixed), st);
}

/*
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
    AutoMovieHumanTrunkKeys.column(ctx, st);
  const h: IAutoMovieHumanTrunkKeys.Heights = AutoMovieHumanTrunkKeys.heights(
    ctx,
    st,
  );
  const where: IAutoMovieHumanTrunkFeatures.ISites =
    AutoMovieHumanTrunkKeys.sites(ctx, st, col);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const reliefs: IAutoMovieLoftRelief[] = AutoMovieHumanTrunkFeatures.all(
    col,
    where,
    diagnostics,
  );
  const {
    shoulder,
    glenohumeral,
  }: ReturnType<typeof AutoMovieHumanShoulderDatum.create> =
    AutoMovieHumanShoulderDatum.create(
      inputs,
      ctx.fixed.stature,
      ctx.seat.side,
      st.shoulderZ,
    );
  const line: IAutoMovieHumanShoulderOutline =
    AutoMovieHumanShoulderLine.create(
      { y: ctx.shoulderY, z: st.shoulderZ },
      ctx.seat.lateral,
    );
  const radius: number = inputs.bicep / (2 * Math.PI);
  const cap: IAutoMovieHumanShoulderOutline =
    AutoMovieHumanShoulderCap.create(line.at(ctx.shoulderY), ctx.shoulderY, {
      y: glenohumeral[1],
      z: glenohumeral[2],
      radius,
    });
  const bustS: IAutoMovieHumanTrunkSection = col.at(h.bust);
  const bustPoint: [number, number, number] =
    AutoMovieHumanTrunkPaths.point(
      bustS,
      reliefs,
      Math.min(0.8 * bustS.width, inputs.bustSpan / 2),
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
    oval: { glenohumeral, radius, cap },
    pitch: ringPitch(inputs.hip / (2 * Math.PI)),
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
