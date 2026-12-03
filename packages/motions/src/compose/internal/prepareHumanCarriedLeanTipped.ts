import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * The carrier's lean against the load of a carried person: a load on the back
 * brings the trunk forward, a load before the chest or pulled from ahead brings
 * it back, so the carrier's and the load's common centre of mass stays over the
 * feet.
 *
 * The lean is an additive layer, as breath and affect are: the whole body
 * pitches about the midpoint of its planted feet by the angle, the inverted
 * pendulum whose moment balance the angle solves (`HumanLoad.lean`), on top of
 * whatever the carrier's own action holds, so a walk keeps its joints and
 * counter-rotation and its feet stay planted. A walk keeps its trunk for
 * itself, so the lean cannot be part of `bearing`, which is an overlay; the
 * composition schedules the layer over the carry: `layers: { carrier: [{ layer:
 * HumanCarriedLean.layer("piggyback"), from: { of: "carry" }, to: { of:
 * "carry", event: "end" }, fade: HumanCarried.TAKE }] }`, with `carry` the
 * anchor of the carrier's action.
 *
 * The direction is the mechanics' and the load-carriage literature's: the
 * trunk's forward lean grows with a load carried on the back (Knapik, Harman
 * and Reynolds 1996, "Load carriage using packs", Applied Ergonomics 27, a
 * review). The sizes are provisional: no study of carrying a whole person was
 * read for them. A piggyback leans 20 degrees forward, a load over the shoulder
 * 10; a cradle and the drags lean back 10. The dance lifts and the two
 * bearers' hand seats have no table angle: their lean is the coupled load's
 * moment balance alone (`HumanCarriedCouplingLoad.load`), and none without it;
 * a hand seat's load hangs between its bearers, beside each rather than
 * before or behind, so a table pitch would misstate it.
 *
 * `bearing` performed as its own action tips the carrier by the coupled pair's
 * own balance through `tipped` (`AutoMovieMotionHumanBearing.couple`, a lone
 * bearer's stance, from `HumanCarriedCouplingLoad.lean`), forward and
 * sideways; performed over a
 * walk, which keeps its trunk, the composition schedules that tip as a layer
 * (`coupled`); the table's layer is left for a carry with no person.
 *
 * First pass: the layer's lean is a constant of the carry, coming in over the
 * window's fade; it does not follow the carrier's stride.
 */

/*
 * The whole body tipped about the midpoint of its planted feet: the inverted
 * pendulum a carrier's balance turns. The planted leg goals stay in the
 * world, so the ankles take the tip and the joints the posture holds are
 * kept.
 * Parameter pitch: Degrees added forward.
 * Parameter roll: Degrees added toward the body's right.
 * Returns: The reader of a posture tipped; about the root when no leg is
 * planted.
 */
export function prepareHumanCarriedLeanTipped(
  pitch: number,
  roll: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const legs: IAutoMovieHumanLimbGoal[] = [
      posture.limbs.leftLeg,
      posture.limbs.rightLeg,
    ].filter((g): g is IAutoMovieHumanLimbGoal => g !== undefined);
    const pivot: IAutoMovieVector3 =
      legs.length === 0
        ? posture.root
        : AutoMovieEngineVector3.scale(
            legs.reduce(
              (
                s: IAutoMovieVector3,
                g: IAutoMovieHumanLimbGoal,
              ): IAutoMovieVector3 => AutoMovieEngineVector3.add(s, g.point),
              { x: 0, y: 0, z: 0 },
            ),
            1 / legs.length,
          );
    const own: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(humanPostureHeading(posture)),
      AutoMovieEngineVector3.subtract(pivot, posture.root),
    );
    const turned: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + pitch,
      roll: posture.roll + roll,
    };
    return {
      ...turned,
      root: AutoMovieEngineVector3.subtract(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(turned),
          own,
        ),
      ),
    };
  };
}
