import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
  IAutoMovieModelJointTravel,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { UP } from "../vectors/vector3/UP";
import type { IModelContacts } from "./IModelContacts";
import type { IModelContext } from "./IModelContext";
import { firstModelTurn } from "./firstModelTurn";
import { hostModelAnchor } from "./hostModelAnchor";
import { placeModelAnchor } from "./placeModelAnchor";
import { readModelAnchor } from "./readModelAnchor";

/**
 * A joint's greatest travel in its kind's unit: the stated number, or the turn
 * that brings a point it carries onto a plane, {@link firstModelTurn}.
 *
 * @param frame The joint's frame, in the model.
 * @throws {Error} If the joint does not turn, does not carry the point or never
 *   brings it onto the plane.
 */
export function limitModelJoint(
  context: IModelContext,
  contacts: Pick<
    IModelContacts,
    "carriers" | "groups" | "hosts" | "siteHosts"
  >,
  joint: IAutoMovieModelJointTravel,
  frame: IAutoMovieRigidTransform,
): number | undefined {
  const { id, kind, travel } = joint;
  if (typeof travel !== "object") return travel;
  if (!TURNS.has(kind))
    throw new Error(`a "${kind}" does not turn, so state its travel in metres`);
  const { point, plane } = travel;
  const place = (anchor: IAutoMovieModelAnchor): IAutoMovieRigidTransform => {
    readModelAnchor(context, anchor, new Set(), [id]);
    return placeModelAnchor(context, anchor);
  };
  const carried: IAutoMovieRigidTransform = place(point);
  if (hostModelAnchor(context, contacts, point, null) !== id)
    throw new Error("it does not carry the point its travel ends with");
  const turn: number | null = firstModelTurn(
    frame.position,
    rotateVector(frame.rotation, UP),
    carried.position,
    place(plane),
  );
  if (turn === null)
    throw new Error("no turn brings the point onto the plane its travel ends at");
  return (turn * 180) / Math.PI;
}

/** The kinds that turn about their `+Y`. */
const TURNS: ReadonlySet<IAutoMovieModelJoint["kind"]> = new Set([
  "hinge",
  "knob",
  "crank",
  "wheel",
]);
