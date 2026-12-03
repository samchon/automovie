import type {
  IAutoMovieAxisFrame,
  IAutoMovieRestFrame,
} from "@automovie/interface";

export namespace HumanoidRestFrameData {
  /*
   * A reversed axis at the rig's own rest.
   */
  export const REVERSED: IAutoMovieAxisFrame = { sign: -1, neutral: 0 };

  /*
   * A left hand or finger segment, read on the hand's basis.
   */
  export const LEFT_HAND: IAutoMovieRestFrame = {
    flexion: REVERSED,
    abduction: REVERSED,
  };

  /*
   * A right leg's bone: abduction about Z and twist about Y.
   */
  export const RIGHT_LEG: IAutoMovieRestFrame = {
    abduction: REVERSED,
    twist: REVERSED,
  };
}
