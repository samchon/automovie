import type { HandToolDrawFigures } from "./HandToolDrawFigures";
import type { HandToolDrawModel } from "./HandToolDrawModel";

export interface IHandToolDrawModel {
  name: HandToolDrawModel | undefined;
  figures: HandToolDrawFigures;
}
