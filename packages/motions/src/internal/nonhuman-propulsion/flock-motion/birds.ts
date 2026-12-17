import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieMotionFlock } from "../../../primitives/entity/animal/AutoMovieMotionFlock";
import { plan } from "./plan";

/**
 * Fly a bird flock in the wake of a moving guide.
 *
 * The guide's origin supplies the flock's attraction target on the guide's
 * film clock. Use `lead` to balance following the guide with following nearby
 * birds. Include the guide in the shot separately if it is visible.
 *
 * @returns World frame plans in bird order, or the flock's refusal.
 * @see {@link https://www.red3d.com/cwr/papers/1987/boids.html | Reynolds (1987), distributed flocking}
 * @see {@link https://github.com/mrdoob/three.js/blob/55ac1a2b1c21705e768cac2d0542f48d7e69bd32/examples/webgl_gpgpu_birds_gltf.html | Three.js bird steering and separate wing animation}
 */
export function birds(
  props: AutoMovieMotionFlock.IBirds,
): AutoMovieMotionFlock.IResult {
  const { guide, ...flock }: AutoMovieMotionFlock.IBirds = props;
  return plan({
    ...flock,
    start: guide.start,
    end: guide.end,
    goal: (time: number): IAutoMovieVector3 =>
      guide.at(time).transform.position,
  });
}
