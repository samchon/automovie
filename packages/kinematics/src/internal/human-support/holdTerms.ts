import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IBodyTerms } from "../body-solve/IBodyTerms";

/**
 * State what a declaration leaves open in one contact.
 *
 * @param props.id The contact, the same for as long as it lasts.
 * @param props.bone The held bone's world frame in the reference.
 * @param props.face The contact's world frame, +Y out of the support.
 * @param props.slide Metres that the place may move each way on the face.
 * @param props.turn Degrees that the part may turn about the normal.
 * @param props.roll Degrees that it may roll about the face's +X, a handle's axis.
 * @param props.on The bone that carries the place.
 * @returns `undefined` for a contact that gives in nothing and lies on nothing that moves.
 */
export function holdTerms(props: {
  id: string;
  bone: IAutoMovieRigidTransform;
  face: IAutoMovieRigidTransform;
  slide?: number;
  turn?: { min: number; max: number };
  roll?: { min: number; max: number };
  on?: IBodyMount;
}): IBodyTerms | undefined {
  const { id, bone, face, slide, turn, roll, on } = props;
  const point: IAutoMovieVector3 = Rigid.prepareLocalPoint(bone)(face.position);
  function along(axis: IAutoMovieVector3): IAutoMovieVector3 {
    return Rigid.prepareLocalDirection(bone)(Q.rotateVector(face.rotation, axis));
  }
  const motions: IBodyFreedom.IMotion[] = [];
  if (slide !== undefined) for (const axis of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }])
    motions.push({ type: "slide", axis: along(axis), point, least: -slide, most: slide });
  if (turn) motions.push({ type: "turn", axis: along({ x: 0, y: 1, z: 0 }), point, least: turn.min, most: turn.max });
  if (roll) motions.push({ type: "turn", axis: along({ x: 1, y: 0, z: 0 }), point, least: roll.min, most: roll.max });
  if (!motions.length && !on) return undefined;
  return { free: motions.length ? [{ id, share: 1, motions }] : [], span: null, on: on ?? null };
}
