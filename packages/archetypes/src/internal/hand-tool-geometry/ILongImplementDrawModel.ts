import type { LongImplementDrawFigures } from "./LongImplementDrawFigures";
import type { LongImplementDrawModel } from "./LongImplementDrawModel";

export interface ILongImplementDrawModel {
  name: LongImplementDrawModel | undefined;
  figures: LongImplementDrawFigures;
}
