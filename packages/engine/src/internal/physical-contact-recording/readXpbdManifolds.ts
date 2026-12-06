import type {
  AutoMovieEngineXpbdWorld,
} from "../../physics/AutoMovieEngineXpbdWorld";
import { add } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";

export function readXpbdManifolds(
  contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
  h: number,
): AutoMovieEngineXpbdWorld.IManifold[] {
  /*
   * A step's touching pairs that responded, one manifold each: non-sensor pairs
   * with their normal from the first collider toward the second and every patch
   * point's world witness midpoint, its separation where the step found it and
   * the normal impulse the step transferred there: the position passes'
   * multiplier over the substep, `lambda / h`, plus the velocity passes' impulse,
   * which together are the momentum the contact gave each body.
   * @param contacts The step's contacts, the points of one pair adjacent.
   * @param h The substep, seconds.
   * @returns Fresh manifolds, in pair order; their colliders are the contacts'.
   */
  const result: AutoMovieEngineXpbdWorld.IManifold[] = [];
  for (const contact of contacts) {
    if (contact.a.sensor || contact.b.sensor) continue;
    let manifold: AutoMovieEngineXpbdWorld.IManifold | undefined =
      result[result.length - 1];
    if (manifold === undefined || manifold.pair !== contact.pair) {
      manifold = {
        pair: contact.pair,
        a: contact.a,
        b: contact.b,
        normal: { ...contact.normal },
        friction: contact.friction,
        points: [],
      };
      result.push(manifold);
    }
    manifold.points.push({
      point: scale(
        add(
          add(
            contact.a.body.center,
            rotateVector(
              contact.a.body.orientation,
              contact.localA,
            ),
          ),
          add(
            contact.b.body.center,
            rotateVector(
              contact.b.body.orientation,
              contact.localB,
            ),
          ),
        ),
        0.5,
      ),
      separation: contact.detected,
      impulse: contact.normalLambda / h + contact.velocityImpulse,
    });
  }
  return result;
}
