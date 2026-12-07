import type { SmokingPropDrawFigures } from "./SmokingPropDrawFigures";
import type { SmokingPropDrawModel } from "./SmokingPropDrawModel";

export interface ISmokingPropDrawModel {
  name: SmokingPropDrawModel | undefined;
  figures: SmokingPropDrawFigures;
}
