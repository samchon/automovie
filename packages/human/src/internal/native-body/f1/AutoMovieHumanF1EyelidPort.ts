import type {
  IAutoMovieConstructionNode,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanEyePlacement } from "../../head/eye-construction/IHumanEyePlacement";
import type { IHumanEyelidPortParams } from "../../head/eyelid-port/IHumanEyelidPortParams";
import { attachHumanEyelidPort } from "../../head/eyelid-port/attachHumanEyelidPort";
import { humanEyelidPortBand } from "../../head/eyelid-port/humanEyelidPortBand";

/**
 * Bilateral eyelid port attachment delegating to the general parameterized
 * builder using the supplied eyelid margins.
 */
export namespace AutoMovieHumanF1EyelidPort {
  /** The eyelid band certifies that the corresponding pocket was admitted. */
  export function band(pocket: string): string {
    return humanEyelidPortBand(pocket);
  }

  /**
   * Attach both eyelid bands from injected frontal arch parameters
   * between the head wall and the orbital pockets.
   */
  export function attach(
    placed: IHumanEyePlacement,
    host: IAutoMovieConstructionNode,
    trunk: IAutoMovieViewPart,
    pockets: readonly [IAutoMovieViewPart, IAutoMovieViewPart],
    params: IHumanEyelidPortParams,
    hostSurface?: IAutoMovieSolidSurface,
    lofts?: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
  ): IAutoMovieConstructionNode {
    return attachHumanEyelidPort(
      placed,
      host,
      trunk,
      pockets,
      params,
      hostSurface,
      lofts,
    );
  }
}
