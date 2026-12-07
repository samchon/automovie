import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBowling,
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMoviePhysicalFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { UP } from "../reference-frames/UP";
import { tipOver } from "./readToppled-operations/tipOver";

/**
 * Credit the pinfall of a baked bowling delivery: the pins down at the end of
 * its cache, in rack order.
 *
 * USBC counts a pin knocked down or off the deck; a pin moved but standing does
 * not count. A pin is down when its axis leans past its tip-over angle, atan(r
 * / h), where its centre of mass passes over the rim of its base: r is the
 * largest horizontal reach of the hull vertices on the base plane and h the
 * centre-of-mass height above it. Taking the vertex circumradius rather than
 * the footprint's inradius makes the angle slightly larger, so a borderline
 * lean is credited as standing.
 * Parameter props: The placed `pins`, each upright on its base with +Y along its
 * axis, and the baked `result` deck whose cache holds them.
 * Returns: The ids of the pins down at the cache end.
 * When a pin has no hull base below its centre of mass, or
 * is missing from the cache.
 */
export function readToppled(
  props: IAutoMovieMotionHumanBowling.IReadPinfall,
): string[] {
  const last: IAutoMoviePhysicalFrame = props.result.cache.at(
    props.result.cache.end,
  );
  return props.pins
    .filter((pin: IAutoMovieMotionHumanPrecisionDeck.IRigid): boolean => {
      const root: IAutoMovieRigidTransform | undefined =
        last.bodies[pin.id]?.root;
      if (root === undefined)
        throw new RangeError(`Bowling pin ${pin.id} is not in the deck cache`);
      return (
        AutoMovieEngineQuaternion.rotateVector(root.rotation, UP).y <
        Math.cos(tipOver(pin))
      );
    })
    .map((pin: IAutoMovieMotionHumanPrecisionDeck.IRigid): string => pin.id);
}
