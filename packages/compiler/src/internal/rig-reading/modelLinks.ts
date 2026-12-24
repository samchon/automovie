import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePhysicalShape,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { carrierOf } from "./carrierOf";
import { linkMass } from "./linkMass";
import { linkParts } from "./linkParts";

/**
 * Give each link of a model its mass and its solids.
 *
 * A link without matter has the mass 0. The mass of a link is unknown as soon as one of its
 * parts has matter without a mass, when a stated mass has no centre or no inertia, or when a
 * part with a mass rides no single link. The last one counts for the root.
 *
 * A body from outside states one mass for all its parts, and none of them has one of its
 * own. That mass holds. A body that is the sum of its parts lacks what one of them lacks.
 *
 * A link that a supplied rig holds fixed is no link here. Its matter goes to the link
 * before it that moves.
 */
export function modelLinks(
  source: IModelSource,
  tree: IModelTree,
): readonly IAutoMovieRigLink[] {
  const lines: ReadonlySet<string> = new Set(
    source.lines.map((line) => line.id),
  );
  const parts: ReadonlyMap<string, readonly string[]> = linkParts(source, tree);
  const masses: Map<string, IAutoMovieCombinePhysicalMassProperties.IPart[]> = new Map();
  const solids: Map<string, IAutoMoviePhysicalShape[]> = new Map();
  const unweighed: ReadonlySet<string> = new Set(source.unweighed);
  const unknown: Set<string> = new Set();
  if (source.entity === null) readParts();
  else readBodies(source.entity);
  return [...tree.frames.keys()].map(
    (id): IAutoMovieRigLink => ({
      id,
      mass: unknown.has(id) ? null : linkMass(masses.get(id) ?? []),
      solids: solids.get(id) ?? [],
    }),
  );

  function readParts(): void {
    for (const [link, own] of parts) {
      const toLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
        tree.frames.get(link)!,
      );
      for (const part of own) {
        if (Object.hasOwn(source.moments, part))
          weigh(link, toLink, source.moments[part]!);
        else if (unweighed.has(part) || (source.masses[part] ??
          0) > 0)
          unknown.add(link);
        for (const shape of source.solids[part] ??
          [])
          place(link, toLink, shape);
      }
    }
  }

  function readBodies(entity: NonNullable<IModelSource["entity"]>): void {
    const riding: Set<string> = new Set();
    for (const body of entity.bodies) {
      const { link, frame: toLink } = carrierOf(source, tree, body.link);
      for (const part of body.parts) riding.add(part);
      for (const shape of body.shapes) place(link, toLink, shape);
      const centre = body.body?.centerOfMass;
      const summed: boolean = body.body === null ||
        body.parts.some((part) => Object.hasOwn(source.moments, part));
      if (summed && body.parts.some((part) => unweighed.has(part)))
        unknown.add(link);
      if (body.body === null) continue;
      if (!centre || body.inertia === undefined) unknown.add(link);
      else
        weigh(link, toLink, {
          mass: body.body.mass,
          centerOfMass: centre,
          inertia: body.inertia,
          inertiaRotation: body.principal ?? AutoMovieGeometryQuaternion.identity(),
        });
    }
    for (const [link, own] of parts)
      if (
      own.some((part) => unweighed.has(part) && !riding.has(part))
    )
      unknown.add(link);
    for (const [part, mass] of Object.entries(source.masses))
      if (mass > 0 && !riding.has(part) && !lines.has(part))
        unknown.add(tree.root);
  }

  function weigh(
    link: string,
    toLink: IAutoMovieRigidTransform,
    part: IAutoMovieCombinePhysicalMassProperties.IPart,
  ): void {
    const own: IAutoMovieCombinePhysicalMassProperties.IPart[] = masses.get(link) ??
      [];
    own.push({
      mass: part.mass,
      centerOfMass: AutoMovieGeometryRigidTransform.preparePoint(toLink)(
        part.centerOfMass,
      ),
      inertia: part.inertia,
      inertiaRotation: AutoMovieGeometryQuaternion.multiply(
        toLink.rotation,
        part.inertiaRotation,
      ),
    });
    masses.set(link, own);
  }

  function place(
    link: string,
    toLink: IAutoMovieRigidTransform,
    shape: IAutoMoviePhysicalShape,
  ): void {
    const own: IAutoMoviePhysicalShape[] = solids.get(link) ?? [];
    own.push({
      ...shape,
      transform: AutoMovieGeometryRigidTransform.prepareCompose(toLink)(
        shape.transform,
      ),
    });
    solids.set(link, own);
  }
}
