import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanFootSurface,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFootSurfaceDerive } from "../../../internal/foot/foot-surface/humanFootSurfaceDerive";

/**
 * Source paths for the original rigid polygon foot, sampled from the same
 * published construction curves as the skin. No skin mesh is built. The foot's
 * material stations run from the heel toward the toes. Its path at the
 * existing Midfoot joint's longitudinal coordinate belongs to both rigid
 * modules; the forefoot continues on that same source chain. Rigid articulation
 * can open this seam, as in the original display. Named plantar samples
 * identify anatomy, not guaranteed floor contacts.
 */
export namespace AutoMovieHumanFootSurface {
  /**
   * Sample final calibrated curves once without retaining body/input state.
   * Every principal foot station survives, with a shared source path at
   * Midfoot and eight uniform phases plus named and footprint-extremum phases.
   * Source extrema use 64 phase brackets and 40 bounded golden-section steps;
   * the landmark definition is limited to these retained source paths. No
   * point is lowered to a floor, fitted to a target or inferred from girth.
   */
  export function derive(
    body: IAutoMovieHumanBodyCalibration,
    scale: number,
  ): IAutoMovieResult<IAutoMovieHumanFootSurface.IOutput, IAutoMovieGeometryError, null> {
    return humanFootSurfaceDerive(body, scale);
  }
}
