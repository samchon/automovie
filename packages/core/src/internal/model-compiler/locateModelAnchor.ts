import type {
  IAutoMovieAffordance,
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { prepareFromEuler } from "../rotation/quaternion/prepareFromEuler";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import type { IModelBounds } from "./IModelBounds";
import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { findModelMember, type IModelName } from "./findModelMember";
import { orientModelAnchor } from "./orientModelAnchor";
import { readModelPart, type IModelPartReading } from "./readModelPart";
import { measureModelBounds } from "./shapes/measureModelBounds";
import { stationModelAnchor } from "./stationModelAnchor";

/** An anchor's frame, fixed to one part or to the model. */
export interface IModelLocation {
  /** The part or line the frame is fixed to, or `null` for the model. */
  readonly member: IModelMember | null;

  /** The frame in that part's, or in the model's. */
  readonly frame: IAutoMovieRigidTransform;
}

/**
 * Compute an anchor's frame in its own part: the starting point, `offset`,
 * `turn` or `facing`, and `reach`.
 *
 * Follows `joint_location` of build123d `fce780c8c0`
 * (`src/build123d/joints.py`, `RigidJoint`), `to_align_offset` and the
 * intrinsic X, Y, Z order of `Rotation` (`src/build123d/geometry.py`).
 *
 * @throws {Error} If the anchor names nothing or asks what its part lacks.
 */
export function locateModelAnchor(
  context: IModelContext,
  anchor: IAutoMovieModelAnchor,
): IModelLocation {
  const start: IModelLocation = startModelAnchor(context, anchor);
  let position: IAutoMovieVector3 = start.frame.position;
  let rotation: IAutoMovieQuaternion = start.frame.rotation;
  if (anchor.axes === "model") {
    if (start.member === null) rotation = MODEL_ORIGIN.rotation;
    else if (start.member.frame === null)
      throw new Error(
        `axes: "model" asks how "${start.member.id}" lies, which its connection is computing`,
      );
    else rotation = inverse(start.member.frame.rotation);
  }
  if (anchor.offset !== undefined)
    position = add(position, rotateVector(rotation, vector(anchor.offset)));
  if (anchor.turn !== undefined)
    rotation = normalize(
      multiply(
        rotation,
        prepareFromEuler()({ ...vector(anchor.turn), order: "XYZ" }),
      ),
    );
  if (anchor.facing !== undefined) {
    const read: IAutoMovieQuaternion = inverse(rotation);
    rotation = normalize(
      multiply(
        rotation,
        orientModelAnchor(
          anchor.facing,
          (name: "x" | "y" | "z"): IAutoMovieVector3 =>
            rotateVector(
              read,
              rotateVector(start.part.rotation, {
                x: 0,
                y: 0,
                z: 0,
                [name]: 1,
              }),
            ),
        ),
      ),
    );
  }
  if (anchor.reach !== undefined)
    position = add(position, rotateVector(rotation, vector(anchor.reach)));
  for (const value of [...Object.values(position), ...Object.values(rotation)])
    if (!Number.isFinite(value))
      throw new Error("an anchor's distances and angles must be finite");
  return { member: start.member, frame: { position, rotation } };
}

/** The starting frame, beside the frame of the named part itself. */
interface IModelStart extends IModelLocation {
  readonly part: IAutoMovieRigidTransform;
}

function startModelAnchor(
  context: IModelContext,
  anchor: IAutoMovieModelAnchor,
): IModelStart {
  if (anchor.contact !== undefined) {
    const contact: IModelLocation = locateModelContact(context, anchor.contact);
    return { ...contact, part: contact.frame };
  }
  if (anchor.part === null)
    return { member: null, frame: MODEL_ORIGIN, part: MODEL_ORIGIN };
  const part: IModelPartReading = readModelPart(context, anchor.part);
  let local: IAutoMovieRigidTransform = MODEL_ORIGIN;
  if (anchor.station !== undefined) {
    if (part.surface === null)
      throw new Error(`"${anchor.part}" is no sweep, so it has no station`);
    local = stationModelAnchor(part.surface(), anchor.station);
  } else if (anchor.align !== undefined) {
    const bounds: IModelBounds | null = measureModelBounds(part);
    if (bounds === null)
      throw new Error(`"${anchor.part}" has no shape to align to`);
    local = {
      position: { x: 0, y: 0, z: 0 },
      rotation: MODEL_ORIGIN.rotation,
    };
    for (const axis of ["x", "y", "z"] as const) {
      const side: "min" | "center" | "max" | undefined = anchor.align[axis];
      if (side !== undefined)
        local.position[axis] =
          side === "center"
            ? (bounds.min[axis] + bounds.max[axis]) / 2
            : bounds[side][axis];
    }
  }
  return {
    member: part.member,
    frame: prepareCompose(part.frame)(local),
    part: part.frame,
  };
}

/** The frame of a joint or site of this model or of a nested one. */
function locateModelContact(context: IModelContext, id: string): IModelLocation {
  const own: IAutoMovieModelJoint | IAutoMovieModelSite | undefined =
    context.contacts.get(id);
  if (own !== undefined) return locateModelAnchor(context, own.at);
  const { member, inner }: IModelName = findModelMember(context, id);
  const found: IAutoMovieAffordance | undefined =
    member.form?.nested?.model.affordances.find(
      (affordance: IAutoMovieAffordance): boolean => affordance.id === inner,
    );
  if (found === undefined)
    throw new Error(`"${member.id}" has no joint or site named "${inner}"`);
  return {
    member,
    frame: {
      position: found.frame.translation,
      rotation: found.frame.rotation,
    },
  };
}

function vector(
  partial: Readonly<Partial<IAutoMovieVector3>>,
): IAutoMovieVector3 {
  return { x: partial.x ?? 0, y: partial.y ?? 0, z: partial.z ?? 0 };
}
