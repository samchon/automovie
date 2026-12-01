import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";

/*
 * Read the prop a hand holds at an action's entry.
 * Parameter context: The action's context.
 * Parameter side: The holding hand.
 * Parameter prop: The prop's subject id.
 * Returns: The prop in the hand's grip frame.
 * An `affordance` refusal when that hand does not hold
 * that prop at the entry, naming what it holds; a `participant` refusal on
 * `side` when the body has no bone for that hand, naming the hands it has.
 */
export function motionHumanHeld(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry" | "prop">,
  side: AutoMovieHumanSide,
  prop: string,
): IAutoMovieMotionHumanHeld.IHeld {
  const held: string | undefined = context.entry.holds[side];
  if (held !== prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop,
      feasible: {
        kind: "alternatives",
        values: held === undefined ? [] : [held],
      },
      reason: `the ${side} hand ${held === undefined ? "holds nothing" : `holds ${held}`}, not ${prop}`,
      fix: `pick ${prop} up with the ${side} hand first, or perform the action with the hand that holds it`,
    });
  // A body without that hand's bone has no frame to hold anything in.
  function handless(): IAutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "side",
      value: side,
      feasible: {
        kind: "alternatives",
        values: (["left", "right"] as const).filter(
          (other: AutoMovieHumanSide): boolean =>
            readHumanBone(context.body, `${other}Hand`) !== undefined,
        ),
      },
      reason: `the body has no ${side}Hand bone to hold ${prop} in`,
      fix: "perform the action with a hand the body has, or with a body whose skeleton has that hand",
    });
  }
  if (readHumanBone(context.body, `${side}Hand`) === undefined)
    throw handless();
  const read: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const world: IAutoMovieRigidTransform = read.frame(context.entry.seconds);
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    context.body,
    context.entry.pose,
    undefined,
    HumanHand.frameBones(context.body, side, "grip"),
  );
  const rotation: IAutoMovieQuaternion | undefined = bones.get(
    `${side}Hand`,
  )?.worldRotation;
  if (rotation === undefined) throw handless();
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(rotation);
  return {
    prop,
    side,
    frame: {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(
          world.position,
          HumanHand.frame(context.body, bones, side, "grip").point,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, world.rotation),
      ),
    },
    affordances: read.prop.affordances ?? [],
  };
}
