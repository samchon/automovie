import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationBounds,
  IAutoMovieFormationMemberExtent,
  IAutoMovieSampledFormationMotion,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";

export function prepareFormationSubjectBox(
  formation: IAutoMovieCompiledFormation,
  member: IAutoMovieFormationMemberExtent.IResult,
): (motion: IAutoMovieSampledFormationMotion) => IAutoMovieSubjectBox {
  const pad: number = Math.max(0, formation.projectionRadius);
  const bounds = AutoMovieEnginePopulationFormation.prepareTransformFormationBounds(
    formation.bounds,
    formation.anchor,
    formation.facingDeg,
  );
  return (motion: IAutoMovieSampledFormationMotion): IAutoMovieSubjectBox => {
    const moved: IAutoMovieFormationBounds = bounds(motion);
    return {
      min: {
        x: moved.min.x - pad,
        y: moved.min.y + member.min,
        z: moved.min.z - pad,
      },
      max: {
        x: moved.max.x + pad,
        y: moved.max.y + member.max,
        z: moved.max.z + pad,
      },
    };
  };
}
