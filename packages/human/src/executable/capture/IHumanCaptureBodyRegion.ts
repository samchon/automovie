import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One region the whole-body close-ups frame. */
export interface IHumanCaptureBodyRegion {
  /** Short region identifier. */
  readonly name: string;

  /** The primary anchor of the posed region. */
  readonly centre: AutoMovieHumanoidBone;

  /** Minimum framing distance at the original field of view, in metres. */
  readonly distance: number;

  /** The poses that move any of these bones are framed here. */
  readonly bones: readonly AutoMovieHumanoidBone[];

  /** Also include the other posed bones when fitting a terminal chain. */
  readonly span?: boolean;

  /** Names of the `HUMAN_CAPTURE_BODY_VIEWS` each pose is drawn from. */
  readonly views: readonly string[];
}
