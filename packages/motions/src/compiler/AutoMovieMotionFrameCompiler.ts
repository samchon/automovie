import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compileHumanFrameQuery } from "../internal/motion-compiler/compileHumanFrameQuery";
import { prepareHumanReferenceFloor } from "../internal/motion-compiler/frame/prepareHumanReferenceFloor";
import { humanFrameHeading } from "../internal/reference-frames/humanFrameHeading";

/** Bind declared measurements and scene queries to individual action occurrences. */
export namespace AutoMovieMotionFrameCompiler {
  /**
   * Select a frame service without reading an action. Each application of the
   * plan binds a separate occurrence. Keep the declared operands immutable.
   * Time-dependent readers sample at action-local seconds after binding.
   *
   * @example
   *   const reach = AutoMovieMotionFrameCompiler.compile({
   *     type: "distance",
   *     args: ["arm", 0.5],
   *   });
   *   const metres = reach(context);
   */
  export function compile<K extends keyof IAutoMovieMotionHumanFrame.IInputs>(
    query: IAutoMovieMotionHumanFrame.IQuery<K>,
  ): (context: IAutoMovieMotionHumanActionContext) => IAutoMovieMotionHumanFrame.IOutputs[K] {
    return compileHumanFrameQuery<K>(query);
  }

  /**
   * A horizontal frame on the floor: an origin and a heading, with readers that
   * turn points between the frame and the world. Local `x` points toward the
   * frame's left, `y` up and `z` forward, metres. A heading of 0° faces world
   * +Z and 90° faces world +X.
   *
   * @param origin The frame's origin, world metres.
   * @param yaw The heading, degrees about world +Y.
   * @returns The frame's readers.
   */
  export function floor(
    origin: IAutoMovieVector3,
    yaw: number,
  ): IAutoMovieMotionHumanFrame.IFloor {
    return prepareHumanReferenceFloor(origin, yaw);
  }

  /**
   * The heading a world rotation faces on the floor: its forward axis (+Z)
   * projected on the floor, as `floor` measures a heading. A rotation facing
   * straight up or down reads 0°.
   *
   * @param rotation A world rotation.
   * @returns Degrees about world +Y, in (-180, 180].
   */
  export function heading(rotation: IAutoMovieQuaternion): number {
    return humanFrameHeading(rotation);
  }
}
