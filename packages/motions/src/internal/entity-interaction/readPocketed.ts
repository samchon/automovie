import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBilliards,
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMoviePhysicalFrame,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRolling } from "./readPocketed-operations/IRolling";
import { plan } from "./readPocketed-operations/plan";
import { radius } from "./readPocketed-operations/radius";

/**
 * Credit the balls a baked precision shot drops into a pocket or a cup, in the
 * order they drop.
 *
 * The bed, a cue table's or a green's, has open mouths at its pockets or cup,
 * so a pocketed ball leaves the bed plane. A ball is credited at the first
 * cache frame where its centre is more than one radius below the bed plane, so
 * the whole ball has passed the bed, to the mouth whose plan reach holds it at
 * that frame. A ball that falls below the bed outside every reach left the
 * table over a rail and is never credited.
 * Parameter props: The `balls` to credit, each one rigid sphere whose centre of
 * mass is its centre, the table's `pockets` at bed height and the baked
 * `result` shot.
 * Returns: The pocketed balls in drop order; empty when none drops.
 * When a ball has no sphere shape, there is no pocket, or
 * a ball is missing from the cache.
 */
export function readPocketed(
  props: IAutoMovieMotionHumanBilliards.IReadPocketed,
): IAutoMovieMotionHumanPrecisionDeck.IPocketed[] {
  const { balls, pockets, result }: IAutoMovieMotionHumanBilliards.IReadPocketed =
    props;
  if (pockets.length === 0)
    throw new RangeError("A pocket credit needs at least one mouth");
  const bed: number = pockets[0]!.point.y;
  // The balls still on the table, each with its radius.
  let pending: IRolling[] = balls.map(
    (ball: IAutoMovieMotionHumanPrecisionDeck.IRigid): IRolling => ({
      ball,
      radius: radius(ball),
    }),
  );
  const out: IAutoMovieMotionHumanPrecisionDeck.IPocketed[] = [];
  const frames: number = Math.round(result.cache.end * result.cache.rate);
  for (let index: number = 0; index <= frames && pending.length > 0; ++index) {
    const t: number = index / result.cache.rate;
    const frame: IAutoMoviePhysicalFrame = result.cache.at(t);
    const left: IRolling[] = [];
    for (const rolling of pending) {
      const ball: IAutoMovieMotionHumanPrecisionDeck.IRigid = rolling.ball;
      const id: string = ball.id;
      const root: IAutoMovieRigidTransform | undefined = frame.bodies[id]?.root;
      if (root === undefined)
        throw new RangeError(`Ball ${id} is not in the deck cache`);
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        root.position,
        AutoMovieEngineQuaternion.rotateVector(
          root.rotation,
          ball.profile.segments[0]!.centerOfMass,
        ),
      );
      if (centre.y >= bed - rolling.radius) {
        left.push(rolling);
        continue;
      }
      const mouth: IAutoMovieMotionHumanPrecisionDeck.IPocket | undefined =
        pockets.find(
          (pocket: IAutoMovieMotionHumanPrecisionDeck.IPocket): boolean =>
            plan(centre, pocket.point) <= pocket.reach,
        );
      if (mouth !== undefined)
        out.push({
          ball: id,
          pocket: mouth.id,
          time: result.release + t,
        });
    }
    pending = left;
  }
  return out;
}
