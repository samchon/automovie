import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitLine,
} from "@automovie/interface";

import { humanDigitLineBuild } from "../../internal/digit/digit-line/humanDigitLineBuild";

/**
 * A digit's centre line on its bones: straight legs, one per bone, from a
 * start point, each turning onto the next at its joint over the elbow's rule
 * (`docs/generalization.md`, Arm and hand): the heading blends from one leg's
 * direction to the next by a smoothstep over a half length of the joint's
 * turn, so the line keeps every leg's length along its arc and the
 * straightened digit reaches its full length. The joints are the centres the
 * rig turns about, at the legs' ends along the arc.
 *
 * Fingers and thumb share it: a finger's legs are its three phalanges from
 * its knuckle; the thumb's lead with the stretch of its metacarpal from its
 * root at the web to its MCP, then its two phalanges.
 */
export namespace AutoMovieHumanDigitLine {
  /**
   * Build a line.
   *
   * @param start First point.
   * @param legs Bones from the start, at least one.
   * @param step Spacing of the integrated points, mm.
   */
  export function build(
    start: AutoMovieVector3Tuple,
    legs: readonly IAutoMovieHumanDigitLine.ILeg[],
    step: number,
  ): IAutoMovieHumanDigitLine.ILine {
    return humanDigitLineBuild(start, legs, step);
  }
}
