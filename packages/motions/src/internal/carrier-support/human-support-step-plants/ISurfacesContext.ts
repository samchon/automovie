import type { ISurfacesContextPropResult as IHumanSupportStepPlantsSurfacesContextPropResult } from "./ISurfacesContextPropResult";

/**
 * What a support's surfaces are read from: the step's start and props.
 */
export interface ISurfacesContext {
  /**
   * The step's start, film seconds.
   */
  offset: number;

  /**
   * A support's affordances and its frame at a film second.
   */
  prop(subject: string): IHumanSupportStepPlantsSurfacesContextPropResult;
}
