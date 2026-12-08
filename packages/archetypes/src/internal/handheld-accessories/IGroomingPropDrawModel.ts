import type { GroomingPropDrawFigures } from "./GroomingPropDrawFigures";
import type { GroomingPropDrawModel } from "./GroomingPropDrawModel";

export interface IGroomingPropDrawModel {
  name: GroomingPropDrawModel | undefined;
  figures: GroomingPropDrawFigures;
}
