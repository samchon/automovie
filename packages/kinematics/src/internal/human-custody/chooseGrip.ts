import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import { nearestTurns } from "../body-solve/nearestTurns";
import type { GripKey } from "./GripKey";
import type { IGripArrangement } from "./IGripArrangement";

const FULL_TURN: number = 360;

/**
 * Choose how a hand holds a handle, for all that the hold is to do.
 *
 * Every arrangement is turned to where the hand is most at ease over the given
 * instants, and the easiest one is taken. That is only where the hold begins to
 * be solved. What the arrangement leaves open is returned with it, and the whole
 * body settles it together with everything the hold asks for later.
 *
 * @param props.handle The handle in the prop's frame.
 * @param props.grip The grip socket in the hand bone's frame.
 * @param props.takes The instants at which the hand takes and moves the prop.
 * @param props.uses The instants for which it is taken up. They weigh as much as all the others together.
 * @returns The grip socket in the prop's frame, and what is left open in the hand bone's.
 */
export function chooseGrip(props: {
  readonly handle: Frame;
  readonly grip: Frame;
  readonly arrangements: readonly IGripArrangement[];
  readonly takes: readonly GripKey[];
  readonly uses: readonly GripKey[];
}): { readonly local: Frame; readonly free: readonly IBodyFreedom.IMotion[] } {
  const { handle, grip, arrangements, takes, uses } = props;
  const place = Rigid.prepareCompose(handle);
  const mean = (keys: readonly GripKey[],local: Frame): number =>
    keys.reduce((sum, key) => sum + key(local.rotation), 0) / (keys.length || 1);
  let best: { local: Frame; values: readonly number[]; motions: IGripArrangement["motions"]; ease: number } | undefined;
  for (const { socket, motions } of arrangements) {
    const at = (values: readonly number[]): Frame => place(motions.reduceRight((frame, motion, i) =>
      moved(frame, motion, values[i]!), socket));
    const agreement = (values: readonly number[]): number => {
      const local: Frame = at(values);
      return mean(takes, local) + mean(uses, local);
    };
    const values: readonly number[] = nearestTurns(motions, agreement);
    const ease: number = agreement(values);
    if (!best || ease > best.ease + 1e-9) best = { local: at(values), values, motions, ease };
  }
  const { local, values, motions } = best!;
  // From the handle to the hand bone that now holds it.
  const hand = Rigid.prepareRelative(Rigid.prepareParent(grip)(local))(handle);
  return { local, free: motions.map(({ type, axis, point, least, most }, i) => {
    const full: boolean = type === "turn" && most - least >= FULL_TURN;
    return { type, axis: Q.rotateVector(hand.rotation, axis), point: Rigid.preparePoint(hand)(point),
      least: full ? least : least - values[i]!, most: full ? most : most - values[i]! };
  }) };
}

/** A frame moved by one motion that is given in the same coordinates. */
function moved(frame: Frame, { type, axis, point }: IBodyFreedom.IMotion, value: number): Frame {
  if (type === "slide") return { position: V.addScaled(frame.position, axis, value), rotation: frame.rotation };
  const turn = Q.prepareAxisAngle(axis)(value);
  return { position: V.add(point, Q.rotateVector(turn, V.subtract(frame.position, point))),
    rotation: Q.multiply(turn, frame.rotation) };
}
