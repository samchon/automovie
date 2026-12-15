import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadEarRidge,
} from "@automovie/interface";

import { humanHeadEarRidgeOf } from "../../../internal/head/head-ear-ridge/humanHeadEarRidgeOf";
import { humanHeadEarRidgePort } from "../../../internal/head/head-ear-ridge/humanHeadEarRidgePort";

/**
 * An ear ridge swept on its own anatomical path. A curved helix or crural
 * branch is not represented by a straight long dome. Source points and section
 * widths remain the modeler's inputs. Unbranched paths use the engine's
 * minimally transported planes. Each crural fork borrows its parent's complete
 * section and uses that normal's projected frame while its common coordinate
 * jet turns into the branch's remaining path.
 */
export namespace AutoMovieHumanHeadEarRidge {
  /**
   * Draw one closed ridge, calibration mm, capped at both path ends.
   *
   * @param name Unique anatomical ridge name.
   * @param path Original anatomical path points, world calibration mm.
   * @param normal Initial chart normal for an unbound path.
   * @param height Positive normal relief half extent, calibration mm.
   * @param width Positive transverse half extent, calibration mm.
   * @param ports Named own ports or complete original parent ports.
   * @returns Original view together with its coordinate sources.
   */
  export function of(
    name: string,
    path: ReadonlyArray<AutoMovieVector3Tuple>,
    normal: AutoMovieVector3Tuple,
    height: number,
    width: number,
    ports: IAutoMovieHumanHeadEarRidge.IPorts | undefined = undefined,
  ): IAutoMovieHumanHeadEarRidge.IRidge {
    return humanHeadEarRidgeOf(name, path, normal, height, width, ports);
  }

  /**
   * Publish one complete regular fork from the identical authored ridge.
   *
   * @param owner The identical original ridge and coordinate sources.
   * @param site Named regular fork station.
   * @returns Whole native family, frame and actual available derivatives.
   */
  export function port(
    owner: IAutoMovieHumanHeadEarRidge.IRidge,
    site: string,
  ): IAutoMovieHumanHeadEarRidge.IPort {
    return humanHeadEarRidgePort(owner, site);
  }
}
