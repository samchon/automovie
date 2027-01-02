import {
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePhysicalShape,
  IAutoMovieRigContents,
  IAutoMovieRigForm,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMoviePhysicsLinkInertia } from "@automovie/physics";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";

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
 * @param parts The parts that ride each link.
 */
export function modelLinks(
  source: IModelSource,
  tree: IModelTree,
  parts: ReadonlyMap<string, readonly string[]>,
): readonly IAutoMovieRigLink[] {
  const lines: ReadonlySet<string> = new Set(
    source.lines.map((line) => line.id),
  );
  const masses: Map<string, IAutoMovieCombinePhysicalMassProperties.IPart[]> = new Map();
  const solids: Map<string, IAutoMoviePhysicalShape[]> = new Map();
  const unweighed: ReadonlySet<string> = new Set(source.unweighed);
  const unknown: Set<string> = new Set();
  const omitMass: boolean = source.omitMass === true;
  if (source.entity === null) readParts();
  else readBodies(source.entity);
  const contents: Map<string, IAutoMovieRigContents[]> = omitMass ? new Map() : readFills();
  const formsByLink: Map<string, IAutoMovieRigForm[]> = readForms(contents);
  return [...tree.frames.keys()].map(
    (id): IAutoMovieRigLink => ({
      id,
      mass: omitMass || unknown.has(id)
        ? null
        : AutoMoviePhysicsLinkInertia.combine({ parts: masses.get(id) ?? [] }),
      solids: solids.get(id) ?? [],
      ...(contents.has(id) && { contents: contents.get(id)! }),
      ...(formsByLink.has(id) && { forms: formsByLink.get(id)! }),
    }),
  );

  function readParts(): void {
    for (const [link, own] of parts) {
      const from: ISeen = seenFrom(link);
      const placed: IAutoMoviePhysicalShape[] = listOf(solids, link);
      for (const part of own) {
        if (!omitMass) {
          if (Object.hasOwn(source.moments, part))
            listOf(masses, link).push(from.weigh(source.moments[part]!));
          else if (unweighed.has(part) || (source.masses[part] ??
            0) > 0)
            unknown.add(link);
        }
        for (const shape of source.solids[part] ??
          [])
          placed.push({ ...shape, transform: from.compose(shape.transform) });
      }
    }
  }

  function readBodies(entity: NonNullable<IModelSource["entity"]>): void {
    const riding: Set<string> = new Set();
    for (const body of entity.bodies) {
      const { link } = body;
      for (const part of body.parts) riding.add(part);
      const placed: IAutoMoviePhysicalShape[] = listOf(solids, link);
      for (const shape of body.shapes) placed.push(shape);
      const centre = body.body?.centerOfMass;
      const summed: boolean = body.body === null ||
        body.parts.some((part) => Object.hasOwn(source.moments, part));
      if (summed && body.parts.some((part) => unweighed.has(part)))
        unknown.add(link);
      if (body.body === null) continue;
      if (!centre || body.inertia === undefined) unknown.add(link);
      else
        listOf(masses, link).push({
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

  function readFills(): Map<string, IAutoMovieRigContents[]> {
    const own: Map<string, IAutoMovieRigContents[]> = new Map();
    const rests: ReadonlyMap<string, number> = new Map(
      source.statedRig?.channels?.map(({ id, rest }) => [id, rest]),
    );
    // The first link that a part rides carries what lies in it.
    const carriers: ReadonlyMap<string, string> = new Map(
      source.fills.length === 0
        ? []
        : [...parts].reverse().flatMap(([link, those]) =>
            those.map((part): [string, string] => [part, link]),
          ),
    );
    for (const fill of source.fills) {
      const { part, share, channels, rows } = fill;
      const link: string = carriers.get(part) ?? tree.root;
      const from: ISeen = seenFrom(link);
      for (const mass of AutoMoviePhysicsLinkInertia.atRest({ fill, rests }))
        listOf(masses, link).push(from.weigh(mass));
      listOf(own, link).push({
        share,
        channels,
        rows: rows.map((row) => ({
          share: row.share,
          mass: AutoMoviePhysicsLinkInertia.combine({
            parts: [from.weigh(row.mass)],
          }),
        })),
      });
    }
    return own;
  }

  function readForms(
    linkContents: Map<string, IAutoMovieRigContents[]>,
  ): Map<string, IAutoMovieRigForm[]> {
    const own: Map<string, IAutoMovieRigForm[]> = new Map();
    if (!source.forms?.length) return own;
    for (const entry of source.forms) {
      const link: string = tree.frames.has(entry.link) ? entry.link : tree.root;
      listOf(own, link).push(entry.form);
      const { form } = entry;
      if (omitMass || form.rows.length < 2) continue;
      const firstAt: number = form.rows[0]!.at;
      const lastAt: number = form.rows[form.rows.length - 1]!.at;
      const span: number = lastAt - firstAt;
      if (span <= 0) continue;
      if (form.restMass !== null && form.restMass > 0 && form.restMass < Infinity) {
        const massRows: IAutoMovieRigContents.IRow[] = [];
        let allValid: boolean = true;
        for (let k: number = 0; k < form.rows.length; ++k) {
          const part = AutoMovieGeometryModel.measureFormRowMass(form, k);
          if (part === null) {
            allValid = false;
            break;
          }
          const share: number = (form.rows[k]!.at - firstAt) / span;
          massRows.push({
            share: share <= 0 ? 0 : share >= 1 ? 1 : share,
            mass: AutoMoviePhysicsLinkInertia.combine({ parts: [part] }),
          });
        }
        if (allValid && massRows.length >= 2) {
          listOf(linkContents, link).push({
            share: -firstAt / span,
            channels: [{ id: form.channel, factor: 1 / span }],
            rows: massRows,
          });
        }
      }
    }
    return own;
  }

  /** What is stated in the model at rest, seen from a link. */
  function seenFrom(link: string): ISeen {
    const toLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
      tree.frames.get(link)!,
    );
    const toPoint = AutoMovieGeometryRigidTransform.preparePoint(toLink);
    return {
      compose: AutoMovieGeometryRigidTransform.prepareCompose(toLink),
      weigh: (part) => ({
        mass: part.mass,
        centerOfMass: toPoint(part.centerOfMass),
        inertia: part.inertia,
        inertiaRotation: AutoMovieGeometryQuaternion.multiply(
          toLink.rotation,
          part.inertiaRotation,
        ),
      }),
    };
  }
}

/** The change of frame from the model to a link, for all that rides it. */
interface ISeen {
  readonly compose: (
    transform: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform;
  readonly weigh: (
    part: IAutoMovieCombinePhysicalMassProperties.IPart,
  ) => IAutoMovieCombinePhysicalMassProperties.IPart;
}

/** The list that a link has so far. */
function listOf<Value>(lists: Map<string, Value[]>, link: string): Value[] {
  let own: Value[] | undefined = lists.get(link);
  if (own === undefined) lists.set(link, (own = []));
  return own;
}
