import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePhysicalShape,
  IAutoMovieRigContents,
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
 * What lies in a room goes with the link of the room, and the mass of that link holds it as
 * full as it is while its channels rest.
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
  const contents: ReadonlyMap<string, readonly IAutoMovieRigContents[]> = readFills();
  return [...tree.frames.keys()].map(
    (id): IAutoMovieRigLink => ({
      id,
      mass: unknown.has(id) ? null : linkMass(masses.get(id) ?? []),
      solids: solids.get(id) ?? [],
      ...(contents.has(id) && { contents: contents.get(id)! }),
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

  function readFills(): ReadonlyMap<string, readonly IAutoMovieRigContents[]> {
    const own: Map<string, IAutoMovieRigContents[]> = new Map();
    const rests: ReadonlyMap<string, number> = new Map(
      source.statedRig?.channels?.map(({ id, rest }) => [id, rest]),
    );
    for (const { part, share, channels, rows } of source.fills) {
      const link: string = [...parts].find(([, those]) => those.includes(part))?.[0] ??
        tree.root;
      const toLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
        tree.frames.get(link)!,
      );
      const full: number = channels.reduce(
        (sum, { id, factor }) => sum + factor * (rests.get(id) ?? 0),
        share,
      );
      // Between two shares the contents are a mixture of both, as in every pose.
      const next: number = rows.findIndex((row) => row.share > full);
      const above: number = next < 0 ? rows.length - 1 : next;
      const below: number = next < 0 ? above : Math.max(0, next - 1);
      const way: number = above === below
        ? 1
        : (full - rows[below]!.share) / (rows[above]!.share - rows[below]!.share);
      for (const [row, amount] of [[below, 1 - way], [above, way]] as const) {
        const { mass } = rows[row]!;
        if (amount > 0)
          weigh(link, toLink, {
            ...mass,
            mass: amount * mass.mass,
            inertia: AutoMovieGeometryVector3.scale(mass.inertia, amount),
          });
      }
      own.set(link, [
        ...(own.get(link) ?? []),
        {
          share,
          channels,
          rows: rows.map((row) => ({
            share: row.share,
            mass: linkMass([seenFrom(toLink, row.mass)]),
          })),
        },
      ]);
    }
    return own;
  }

  function weigh(
    link: string,
    toLink: IAutoMovieRigidTransform,
    part: IAutoMovieCombinePhysicalMassProperties.IPart,
  ): void {
    masses.set(link, [...(masses.get(link) ?? []), seenFrom(toLink, part)]);
  }

  function seenFrom(
    toLink: IAutoMovieRigidTransform,
    part: IAutoMovieCombinePhysicalMassProperties.IPart,
  ): IAutoMovieCombinePhysicalMassProperties.IPart {
    return {
      mass: part.mass,
      centerOfMass: AutoMovieGeometryRigidTransform.preparePoint(toLink)(
        part.centerOfMass,
      ),
      inertia: part.inertia,
      inertiaRotation: AutoMovieGeometryQuaternion.multiply(
        toLink.rotation,
        part.inertiaRotation,
      ),
    };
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
