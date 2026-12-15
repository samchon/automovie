import type {
  IAutoMovieHumanFootSource,
  IAutoMovieHumanSiteControls,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanFootSourceAt } from "../../../internal/foot/foot-source/humanFootSourceAt";
import { humanFootSourceFromControls } from "../../../internal/foot/foot-source/humanFootSourceFromControls";
import { humanFootSourceFromRegion } from "../../../internal/foot/foot-source/humanFootSourceFromRegion";
import { humanFootSourcePrepare } from "../../../internal/foot/foot-source/humanFootSourcePrepare";

/**
 * A retained original view and its full native section owner, before lofting.
 */
export namespace AutoMovieHumanFootSource {
  /**
   * Consume original local scalars and their anatomical frame directly. The
   * shared coefficients, phase functions and physical2 availability are the
   * same definition the foot later publishes; no full parent is needed.
   */
  export function fromControls(
    prepared: IAutoMovieHumanSiteControls.IOutput,
  ): IAutoMovieHumanFootSource.ISource {
    return humanFootSourceFromControls(prepared);
  }

  /**
   * Prepare the actual direct source once; generic girth and failed sources
   * remain failures.
   */
  export function prepare(
    part: IAutoMovieViewPart,
  ): IAutoMovieHumanFootSource.IComplete {
    return humanFootSourcePrepare(part);
  }

  /**
   * Read the complete native field without building a temporary loft or
   * substituting missing jets.
   */
  export function at(
    owner: IAutoMovieHumanFootSource.ISource,
    station: number,
  ): IAutoMovieHumanFootSource.IStation {
    return humanFootSourceAt(owner, station);
  }

  /**
   * Borrow a retained interval while keeping explicit full-parent demand
   * truthful.
   */
  export function fromRegion(
    region: IAutoMovieHumanFootSource.IRegion,
    resolve: IAutoMovieHumanFootSource.FromRegionResolve,
  ): IAutoMovieHumanFootSource.IRegional {
    return humanFootSourceFromRegion(region, resolve);
  }
}
