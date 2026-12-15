import type {
  IAutoMovieHumanFootDorsum,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanFootDorsumCreate } from "../../../internal/foot/foot-dorsum/humanFootDorsumCreate";

/**
 * A replaced dorsal source and the additional physical stations it owns.
 */
export namespace AutoMovieHumanFootDorsum {
  /**
   * Replace the misinterpreted ankle-cut roof and its globally coupled natural
   * jets. Actual ankle contacts, the clinical half-length height and retained
   * forward named heights form one new natural dorsal source. Its intervening
   * function changes; lateral/medial outlines are never resampled here.
   */
  export function create(
    input: IAutoMovieHumanFootDorsum.IInput,
  ): IAutoMovieViewPart.IOutline {
    return humanFootDorsumCreate(input);
  }
}
