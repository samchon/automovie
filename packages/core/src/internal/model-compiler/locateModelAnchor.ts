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
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { axisAngle } from "../rotation/quaternion/axisAngle";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { prepareFromEuler } from "../rotation/quaternion/prepareFromEuler";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import { length } from "../vectors/vector3/length";
import { normalize as normalizeVector } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelBounds } from "./IModelBounds";
import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { findModelMember, type IModelName } from "./findModelMember";
import { firstModelTurn } from "./firstModelTurn";
import { keyModelRise } from "./keyModelRise";
import { measureModelExtent } from "./measureModelExtent";
import { nearestModelTurn } from "./nearestModelTurn";
import { orientModelAnchor } from "./orientModelAnchor";
import { placeModelAnchor } from "./placeModelAnchor";
import { centreModelPart } from "./properties/centreModelPart";
import { placeModelSite } from "./properties/placeModelSite";
import { queryModelAnchor } from "./properties/queryModelAnchor";
import { readModelPart, type IModelPartReading } from "./readModelPart";
import { measureModelBounds } from "./shapes/measureModelBounds";
import { spreadModelAnchor } from "./spreadModelAnchor";
import { stateModelStation } from "./stateModelStation";
import { stationModelAnchor } from "./stationModelAnchor";
import { stationModelBar } from "./stationModelBar";
import { touchModelPart } from "./touchModelPart";

/** An anchor's frame, fixed to one part or to the model. */
export interface IModelLocation {
  /** The part or line the frame is fixed to, or `null` for the model. */
  readonly member: IModelMember | null;

  /** The frame in that part's, or in the model's. */
  readonly frame: IAutoMovieRigidTransform;
}

/**
 * Compute an anchor's frame in its own part: the starting point, `spread`,
 * `offset`, one of `turn`, `facing` and `until`, and `reach`.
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
  const start: IModelStart = startModelAnchor(context, anchor);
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
  if (anchor.spread !== undefined)
    position = add(
      position,
      rotateVector(
        rotation,
        spreadModelAnchor(
          anchor.spread,
          (to: IAutoMovieModelAnchor): IAutoMovieVector3 =>
            rotateVector(
              inverse(rotation),
              subtract(
                prepareRelative(frameOf(start.member))(
                  placeModelAnchor(context, to),
                ).position,
                position,
              ),
            ),
        ),
      ),
    );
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
    const { out, along } = anchor.facing;
    if (typeof along === "object" && "to" in along) {
      // The line is taken in the model, where one place gives exactly zero.
      const here: IAutoMovieRigidTransform = prepareCompose(
        frameOf(start.member),
      )({ position, rotation });
      const toward: IAutoMovieVector3 = rotateVector(
        inverse(here.rotation),
        subtract(placeModelAnchor(context, along.to).position, here.position),
      );
      rotation = normalize(
        multiply(
          rotation,
          orientModelAnchor({ out, along: "x" }, () => toward),
        ),
      );
    } else
      rotation = normalize(
        multiply(
          rotation,
          orientModelAnchor(
            { out, ...(along === undefined ? {} : { along }) },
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
  if (anchor.until !== undefined) {
    const { about, point, plane, shortest, within } = anchor.until;
    const axis: IAutoMovieVector3 = normalizeVector(about);
    if (!(length(axis) > 0))
      throw new Error("a turn needs a finite axis of nonzero length");
    const along: IAutoMovieVector3 = rotateVector(rotation, axis);
    const arm: IAutoMovieVector3 = rotateVector(rotation, point);
    const end: IAutoMovieRigidTransform = prepareRelative(
      frameOf(start.member),
    )(placeModelAnchor(context, plane));
    const turn: number | null =
      within === undefined
        ? firstModelTurn(position, along, add(position, arm), end, shortest)
        : nearestModelTurn(position, along, arm, end, within);
    if (turn === null)
      throw new Error("no turn brings the point onto the plane it should end at");
    rotation = normalize(
      multiply(rotation, axisAngle(axis, (turn * 180) / Math.PI)),
    );
  }
  if (anchor.reach !== undefined)
    position = add(position, rotateVector(rotation, vector(anchor.reach)));
  for (const value of [...Object.values(position), ...Object.values(rotation)])
    if (!Number.isFinite(value))
      throw new Error("an anchor's distances and angles must be finite");
  return { member: start.member, frame: { position, rotation } };
}

/** How the part of an anchor that moves or turns toward another lies. */
function frameOf(member: IModelMember | null): IAutoMovieRigidTransform {
  if (member === null) return MODEL_ORIGIN;
  if (member.frame === null)
    throw new Error(
      `an anchor that moves or turns toward another asks how "${member.id}" lies, which its connection is computing`,
    );
  return member.frame;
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
  if (
    anchor.cast !== undefined ||
    anchor.nearest !== undefined ||
    anchor.farthest !== undefined
  ) {
    const found: IAutoMovieRigidTransform = queryModelAnchor(context, anchor);
    if (anchor.part === null)
      return { member: null, frame: found, part: MODEL_ORIGIN };
    const { member, frame }: IModelPartReading = readModelPart(
      context,
      anchor.part,
    );
    return {
      member,
      frame: prepareRelative(member.frame!)(found),
      part: frame,
    };
  }
  if (anchor.part === null) {
    let origin: IAutoMovieRigidTransform = MODEL_ORIGIN;
    if (anchor.align !== undefined)
      origin = alignTo(measureModelExtent(context), anchor.align, () => {
        throw new Error("the whole model has no centroid to align to");
      });
    else if (anchor.stands !== undefined) {
      const rise: number | undefined = context.rises.get(
        keyModelRise(anchor.stands),
      );
      if (rise === undefined)
        throw new Error(
          `no part hangs from this anchor for "${anchor.stands.part}" to stand on the floor`,
        );
      origin = {
        position: { x: 0, y: rise, z: 0 },
        rotation: MODEL_ORIGIN.rotation,
      };
    }
    return { member: null, frame: origin, part: MODEL_ORIGIN };
  }
  const named: IModelName = findModelMember(context, anchor.part);
  if (
    named.member.form === null &&
    named.cell === null &&
    named.inner === null &&
    anchor.align === undefined &&
    anchor.station === undefined &&
    anchor.limb === undefined &&
    anchor.touch === undefined
  )
    // A part's own frame asks nothing of its shape.
    return { member: named.member, frame: MODEL_ORIGIN, part: MODEL_ORIGIN };
  const part: IModelPartReading = readModelPart(context, anchor.part);
  if (anchor.touch !== undefined) {
    if (part.member.frame === null)
      throw new Error(
        `what "${anchor.part}" touches asks how it lies, which its connection is computing`,
      );
    return {
      member: part.member,
      frame: prepareRelative(part.member.frame)(
        touchModelPart(
          context,
          anchor.part,
          placeModelAnchor(context, anchor.touch.about),
          anchor.touch.most,
        ),
      ),
      part: part.frame,
    };
  }
  let local: IAutoMovieRigidTransform = MODEL_ORIGIN;
  if (anchor.station !== undefined) {
    const { surface, run } = part;
    const read: typeof part.station =
      part.station ??
      (surface !== null
        ? stateModelStation("at", (at) => stationModelAnchor(surface(), at))
        : run !== undefined
          ? stateModelStation("at", (at) => stationModelBar(run, at))
          : undefined);
    if (read === undefined)
      throw new Error(`"${anchor.part}" is no part that has stations`);
    local = read(anchor.station);
  } else if (anchor.limb !== undefined) {
    if (part.limb === undefined)
      throw new Error(`"${anchor.part}" is no extrusion, so it has no limb`);
    local = part.limb(anchor.limb).frame;
  } else if (anchor.align !== undefined) {
    const bounds: IModelBounds | null = measureModelBounds(part);
    if (bounds === null)
      throw new Error(`"${anchor.part}" has no shape to align to`);
    local = alignTo(
      part.run === undefined ? bounds : betweenEnds(bounds, part.run),
      anchor.align,
      (): IAutoMovieVector3 => {
        const centre: IAutoMovieVector3 | null = centreModelPart(part);
        if (centre === null)
          throw new Error(`"${anchor.part}" has no solid, so no centroid`);
        return centre;
      },
    );
  }
  return {
    member: part.member,
    frame: prepareCompose(part.frame)(local),
    part: part.frame,
  };
}

/**
 * A straight bar's bounds, whose length runs between its anchors without the
 * round or domed ends beyond them.
 */
function betweenEnds({ min, max }: IModelBounds, run: number): IModelBounds {
  return { min: { ...min, y: -run / 2 }, max: { ...max, y: run / 2 } };
}

/** The point of bounds an `align` names. */
function alignTo(
  bounds: IModelBounds,
  align: NonNullable<IAutoMovieModelAnchor["align"]>,
  centroid: () => IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let centre: IAutoMovieVector3 | undefined;
  for (const axis of ["x", "y", "z"] as const) {
    const side:
      | "min"
      | "center"
      | "centroid"
      | "max"
      | { readonly share: number }
      | undefined = align[axis];
    if (side === "centroid") position[axis] = (centre ??= centroid())[axis];
    else if (typeof side === "object") {
      const { share } = side;
      if (!(share >= 0 && share <= 1))
        throw new Error(`a share of ${share} of its ${axis} lies outside 0 to 1`);
      position[axis] =
        bounds.min[axis] + (bounds.max[axis] - bounds.min[axis]) * share;
    } else if (side !== undefined)
      position[axis] =
        side === "center"
          ? (bounds.min[axis] + bounds.max[axis]) / 2
          : bounds[side][axis];
  }
  return { position, rotation: MODEL_ORIGIN.rotation };
}

/** The frame of a joint or site of this model or of a nested one. */
function locateModelContact(context: IModelContext, id: string): IModelLocation {
  const own: IAutoMovieModelJoint | IAutoMovieModelSite | undefined =
    context.contacts.get(id);
  if (own !== undefined) {
    const near: IModelLocation = locateModelAnchor(context, own.at);
    if (!("to" in own) || own.to === undefined) return near;
    if (near.member === null)
      return { member: null, frame: placeModelSite(context, own).frame };
    if (near.member.frame === null)
      throw new Error(
        `"${id}" spans to another place and asks how "${near.member.id}" lies, which its connection is computing`,
      );
    return {
      member: near.member,
      frame: prepareRelative(near.member.frame)(
        placeModelSite(context, own).frame,
      ),
    };
  }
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
