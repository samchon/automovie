import type { IAutoMovieTransform } from "@automovie/interface";

/** The body's placement and the residuals when its struts use them. */
export interface ISupport {
  placement: IAutoMovieTransform;
  residuals?: readonly number[];
}
