import type {
  IAutoMovieFormationMotion,
  IAutoMovieFormationReform,
  IAutoMoviePopulationPlacement,
  IAutoMovieSampledFormationMotion,
} from "@automovie/interface";

import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { prepareLerp } from "../keyframes/envelopes/prepareLerp";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { prepareFormationCueRatio } from "./prepareFormationCueRatio";
import { prepareFormationMotionVariation } from "./prepareFormationMotionVariation";
import { prepareFormationTiltBlend } from "./prepareFormationTiltBlend";
import { prepareFormationVectorBlend } from "./prepareFormationVectorBlend";
import { prepareHeldFormationSegments } from "./prepareHeldFormationSegments";
import { prepareReformSlots } from "./prepareReformSlots";

export function prepareSampleFormationMotion(
  motions: readonly IAutoMovieFormationMotion[],
  formation: string,
): AutoMovieGeometryPopulationFormation.IFormationMotionReader {
  const cues = motions
    .filter((cue): boolean => cue.formation === formation)
    .sort((left, right): number =>
      left.start - right.start ||
      compareCodeUnits(left.id, right.id),
    );
  const identity: IAutoMovieSampledFormationMotion = {
    translation: { x: 0, y: 0, z: 0 },
    facingOffsetDeg: 0,
    spacingScale: { lateral: 1, depth: 1 },
    reform: null,
  };
  const initial: AutoMovieGeometryPopulationFormation.IFormationMotionSample = {
    motion: identity,
    arrangement: null,
  };
  let retained: AutoMovieGeometryPopulationFormation.IFormationMotionSample = initial;
  const layouts: Pick<IAutoMovieFormationReform, "fromLayout" | "layout">[] = [];
  const segments = cues.map((cue) => {
    const ratio = prepareFormationCueRatio(cue);
    const translation = prepareFormationVectorBlend(cue.from.translation, cue.to.translation);
    const facing = prepareLerp(cue.from.facingOffsetDeg, cue.to.facingOffsetDeg);
    const tilt = prepareFormationTiltBlend(cue.from.tilt, cue.to.tilt);
    const lateral = prepareLerp(cue.from.spacingScale.lateral, cue.to.spacingScale.lateral);
    const depth = prepareLerp(cue.from.spacingScale.depth, cue.to.spacingScale.depth);
    const previous: IAutoMovieFormationReform | null = retained.motion.reform;
    const { layout } = cue;
    const reform: IAutoMovieFormationReform | null = layout === undefined
      ? previous
      : previous === null
        ? { layout, progress: 1 }
        : { fromLayout: previous.layout, layout, progress: 1 };
    const fixedArrangement: AutoMovieGeometryPopulationFormation.IFormationArrangementSample | null =
      layout === undefined
        ? retained.arrangement
        : { index: layouts.push(reform!) - 1, progress: 1 };
    retained = { motion: { ...cue.to, reform }, arrangement: fixedArrangement };
    return {
      start: cue.start,
      end: cue.end,
      retained,
      read: (
        t: number,
      ): AutoMovieGeometryPopulationFormation.IFormationMotionSample => {
        const progress = ratio(t);
        return {
          motion: {
            translation: translation(progress),
            facingOffsetDeg: facing(progress),
            ...tilt(progress),
            spacingScale: { lateral: lateral(progress), depth: depth(progress) },
            reform: layout === undefined ? reform : { ...reform!, progress },
          },
          arrangement: layout === undefined
            ? fixedArrangement
            : { index: fixedArrangement!.index, progress },
        };
      },
    };
  });
  const sample = prepareHeldFormationSegments<AutoMovieGeometryPopulationFormation.IFormationMotionSample>(
    segments,
    initial,
  );
  return Object.assign(
    (t: number): IAutoMovieSampledFormationMotion => sample(t).motion,
    {
      sample,
      variation: prepareFormationMotionVariation(cues, sample, identity),
      prepareSlots: (
        design: IAutoMoviePopulationPlacement,
      ): AutoMovieGeometryPopulationFormation.IFormationSlots =>
        prepareReformSlots(design, layouts),
    },
  );
}
