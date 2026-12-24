import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieLinkBody,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { carrierOf } from "./carrierOf";

/**
 * Take parts out of the links of a model, with their mass and their solids.
 *
 * A body of the entity states one sum over its parts. It is made anew from the parts that
 * stay, each with its own mass. A body from outside states no mass for a single part, so
 * its sum cannot be divided and stays whole.
 */
export function withoutParts(
  source: IModelSource,
  tree: IModelTree,
  parts: ReadonlySet<string>,
): IModelSource {
  if (parts.size === 0) return source;
  const { entity } = source;
  const gone: ReadonlySet<string> = new Set(
    [...parts].flatMap((part) =>
      (source.solids[part] ?? []).map((shape) => shape.id),
    ),
  );
  return {
    ...source,
    masses: rest(source.masses),
    moments: rest(source.moments),
    unweighed: source.unweighed.filter(stays),
    solids: rest(source.solids),
    fixedParts: source.fixedParts.filter(stays),
    joints: source.joints.map((joint) => ({
      ...joint,
      parts: joint.parts.filter(stays),
    })),
    entity: entity === null
      ? null
      : { ...entity, bodies: entity.bodies.flatMap(divide) },
  };

  function stays(part: string): boolean {
    return !parts.has(part);
  }

  function rest<Value>(
    rows: Readonly<Record<string, Value>>,
  ): Readonly<Record<string, Value>> {
    return Object.fromEntries(
      Object.entries(rows).filter(([part]) => stays(part)),
    );
  }

  function divide(body: IAutoMovieLinkBody): readonly IAutoMovieLinkBody[] {
    if (body.parts.every(stays)) return [body];
    const own: string[] = body.parts.filter(stays);
    const shapes: IAutoMoviePhysicalShape[] = body.shapes.filter(
      (shape) => !gone.has(shape.id),
    );
    const weighed: boolean = body.parts.some(
      (part) => !stays(part) && Object.hasOwn(source.moments, part),
    );
    if (body.body === null || !weighed)
      return [{ ...body, parts: own, shapes }];
    if (own.length === 0) return [];
    const { link } = body;
    const carrier = carrierOf(source, tree, link);
    const toLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
      AutoMovieGeometryRigidTransform.prepareCompose(tree.frames.get(carrier.link)!)(
        carrier.frame,
      ),
    );
    const masses: readonly IAutoMovieCombinePhysicalMassProperties.IPart[] = own.flatMap(
      (part) =>
        Object.hasOwn(source.moments, part) ? [source.moments[part]!] : [],
    );
    return [
      { link, parts: own, shapes, body: null },
      ...masses.map((part): IAutoMovieLinkBody => ({
        link,
        parts: [],
        shapes: [],
        body: { mass: part.mass, centerOfMass: AutoMovieGeometryRigidTransform.preparePoint(toLink)(part.centerOfMass) },
        inertia: part.inertia,
        principal: AutoMovieGeometryQuaternion.multiply(toLink.rotation, part.inertiaRotation),
      })),
    ];
  }
}
