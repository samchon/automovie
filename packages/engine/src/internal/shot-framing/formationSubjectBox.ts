import type {
  IAutoMovieFormationSubjectBox,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import { prepareFormationSubjectBox } from "./prepareFormationSubjectBox";

export function formationSubjectBox(
  props: IAutoMovieFormationSubjectBox.IProps,
): IAutoMovieSubjectBox {
  const motion = AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
    props.motions,
    props.formation.id,
  );
  return prepareFormationSubjectBox(props.formation, props.member)(
    motion(Math.max(0, props.seconds)),
  );
}
