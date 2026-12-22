import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieQuaternion as Rotation, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { BodyChoices } from "./BodyChoices";
import type { IBodyCarrier } from "./IBodyCarrier";
import type { IBodyHold } from "./IBodyHold";
import type { IBodyScrew } from "./IBodyScrew";
import { placeBodyFreedoms } from "./placeBodyFreedoms";

/**
 * Find where a hold belongs at some choices for what is free and the pose its
 * carrier shows now.
 *
 * A place on a carrier goes where the carrier takes it from its reference,
 * `C P^-1 T`. Where the carrier only holds the thing that the place is on, `P`
 * is its reference turned by what that hold leaves free, since the hand turns
 * and the thing does not. A turn of `P` thus takes the place the other way.
 *
 * A hold without an attitude carries that of its goal along, which only places
 * the points of the goal and binds no part.
 *
 * @param carrier What carries the hold, null for the world.
 */
export function placeBodyHold(
  { target, attitude, goal, terms: { free } }: Pick<IBodyHold, "target" | "attitude" | "goal" | "terms">,
  carrier: IBodyCarrier | null,
  choices: BodyChoices,
): { readonly frame: Frame; readonly screws: readonly IBodyScrew[] } {
  const asked: Frame = { position: target ?? V.create(0, 0, 0),
    rotation: attitude ?? goal?.requested.rotation ?? Q.identity() };
  let carried: Frame = asked;
  let turned: IBodyScrew[] = [];
  if (carrier) {
    const { pose, bone, reference, grip } = carrier;
    const now: Frame = pose.frame(bone);
    const { frame: before, screws } = placeBodyFreedoms(choices, reference, grip);
    carried = Rigid.prepareCompose(now)(Rigid.prepareRelative(before)(asked));
    const back: Rotation = Q.multiply(now.rotation, Q.inverse(before.rotation));
    const arm: Vector = V.subtract(asked.position, before.position);
    turned = screws.map(({ turn, travel, ...of }) => ({ ...of, turn: V.scale(Q.rotateVector(back, turn), -1),
      travel: V.scale(Q.rotateVector(back, V.add(travel, V.cross(turn, arm))), -1) }));
  }
  const { frame, screws } = placeBodyFreedoms(choices, carried, attitude ? free : []);
  // The hold's own freedom moves its place on from where the carrier has it.
  const shift: Vector = V.subtract(frame.position, carried.position);
  return { frame, screws: [...screws, ...turned.map((item) => ({ ...item, travel: V.add(item.travel, V.cross(item.turn, shift)) }))] };
}
