import type { IAutoMovieCompilerFinding } from "../../errors/IAutoMovieCompilerFinding";
import type { IAutoMoviePoseKeypointFrame } from "../capture/IAutoMoviePoseKeypointFrame";
import type { IAutoMoviePoseKeypointMiss } from "./IAutoMoviePoseKeypointMiss";

/**
 * The per-frame pose-keypoint sidecar of one sequence render: the joints of each
 * body projected to the frame, each under its id in the body's rig, as the
 * caption sidecar accompanies the beauty frames.
 *
 * These are joints, not the landmarks that a rig declares and the `pose` guide
 * pass draws, so a host that conditions on a set of landmarks reads the rendered
 * pass. A host can read the sidecar frame for frame to place, follow or check
 * bodies on screen. `planPoseKeypointSidecar` builds it and
 * `AutoMovieRenderPoseKeypointSidecar.render` serializes it for the host to
 * write; this declaration does not implement that external host.
 */
export interface IAutoMoviePoseKeypointSidecar {
  /** Id of the sequence the sidecar tracks. */
  target: string;

  /** Output frames per second the frames are addressed in, the render clock. */
  fps: number;

  /** Number of output frames, `round(runtime * fps)`, and of `frames`. */
  frameCount: number;

  /** One record per output frame, in play order, `frames[i].frame === i`. */
  frames: IAutoMoviePoseKeypointFrame[];

  /** Ordered preparation and scheduling findings for the whole edit. Absent when none accompany the frames. */
  readonly scheduleFindings?: readonly IAutoMovieCompilerFinding[];

  /**
   * What the frames leave out, by its first frame. A body without joints is
   * missing from the `actors` of its play and stands here; the others are written all the same.
   */
  misses: IAutoMoviePoseKeypointMiss[];
}
