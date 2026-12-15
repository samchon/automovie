import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanF1,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_F1_EYE_PARAMS } from "../../internal/head/HUMAN_F1_EYE_PARAMS";
import type { IHumanEyelidPortParams } from "../../internal/head/eyelid-port/IHumanEyelidPortParams";
import { attachHumanEyelidPort } from "../../internal/head/eyelid-port/attachHumanEyelidPort";
import { humanEyelidPortBand } from "../../internal/head/eyelid-port/humanEyelidPortBand";

/**
 * Bilateral eyelid port attachment delegating to the general parameterized
 * builder with the F1 specimen eyelid preset as the default argument.
 */
export namespace AutoMovieHumanF1EyelidPort {
  /** The eyelid band certifies that the corresponding pocket was admitted. */
  export function band(pocket: string): string {
    return humanEyelidPortBand(pocket);
  }

  /**
   * Attach both eyelid bands from injected frontal arch parameters (defaulting
   * to the F1 specimen preset) between the head wall and the orbital pockets.
   */
  export function attach(
    placed: IAutoMovieHumanF1.IAssembly,
    host: IAutoMovieConstructionNode,
    trunk: IAutoMovieViewPart,
    pockets: readonly [IAutoMovieViewPart, IAutoMovieViewPart],
    params: IHumanEyelidPortParams = HUMAN_F1_EYE_PARAMS.eyelidPort,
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
