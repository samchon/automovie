import type {
  IAutoMovieFormationSubjectBox,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieCorePopulationFormation } from "../../populationRuntime/AutoMovieCorePopulationFormation";
import { prepareFormationSubjectBox } from "./prepareFormationSubjectBox";

export function formationSubjectBox(
  props: IAutoMovieFormationSubjectBox.IProps,
): IAutoMovieSubjectBox {
  const motion = AutoMovieCorePopulationFormation.prepareSampleFormationMotion(
    props.motions,
    props.formation.id,
  );
  return prepareFormationSubjectBox(props.formation, props.member)(
    motion(Math.max(0, props.seconds)),
  );
}
