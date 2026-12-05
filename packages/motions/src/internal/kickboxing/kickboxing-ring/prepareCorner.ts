import type { IAutoMovieMotionHumanKickboxingRing, IAutoMovieVector3 } from "@automovie/interface";

import { prepareWorld as kickboxingRingPrepareWorld } from "./prepareWorld";

/*
 * A bounded fighting area: a square ring on the floor, centred on a point and
 * turned by a heading, inside its ropes. Footwork and staging read it to keep
 * the fighters' stances inside the ropes and to find its corners.
 *
 * The ring is a square of `size` metres between the ropes (GLORY rings are 6.1
 * to 7.3 m inside the ropes; the size is the production's). Corners are named
 * in the ring's own frame: the red and blue corners on one diagonal, the two
 * neutral corners on the other. A ring placed in the scene is read from its own
 * contacts (`of`, `AutoMovieArchetypeRing.create`'s): its centre and floor from the `canvas`, its
 * size from the top ropes on opposite sides, its heading from the placement,
 * and its corners named on its posts' tops, `corner1` (`+X +Z`) blue, `corner3`
 * red, `corner4` and `corner2` the neutral corners.
 */

/**
 * Prepare a corner's floor point, a margin inside the ropes along both sides.
 * Parameter ring: The ring.
 * Parameter margin: How far inside the ropes, metres.
 * Returns: The reader of a corner, world metres.
 */
export function prepareCorner(
  ring: IAutoMovieMotionHumanKickboxingRing.IRing,
  margin: number = 0,
): (corner: IAutoMovieMotionHumanKickboxingRing.Corner) => IAutoMovieVector3 {
  const h: number = ring.size / 2 - margin;
  const local: Record<
    IAutoMovieMotionHumanKickboxingRing.Corner,
    [number, number]
  > = {
    red: [-h, -h],
    blue: [h, h],
    neutralA: [h, -h],
    neutralB: [-h, h],
  };
  const world: (x: number, z: number) => IAutoMovieVector3 =
    kickboxingRingPrepareWorld(ring);
  return (
    corner: IAutoMovieMotionHumanKickboxingRing.Corner,
  ): IAutoMovieVector3 => {
    const [x, z] = local[corner];
    return world(x, z);
  };
}
