import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigForm,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";

/**
 * Give each link of a model its geometric solids and forms with `mass: null`.
 *
 * Pure animation rig assembly performs zero link mass, fill, or inertia tensor calculations.
 *
 * @param parts The parts that ride each link.
 */
export function modelLinks(
  source: IModelSource,
  tree: IModelTree,
  parts: ReadonlyMap<string, readonly string[]>,
): readonly IAutoMovieRigLink[] {
  const solids: Map<string, IAutoMoviePhysicalShape[]> = new Map();
  if (source.entity === null) readParts();
  else readBodies(source.entity);
  const formsByLink: Map<string, IAutoMovieRigForm[]> = readForms();
  return [...tree.frames.keys()].map(
    (id): IAutoMovieRigLink => ({
      id,
      mass: null,
      solids: solids.get(id) ?? [],
      ...(formsByLink.has(id) && { forms: formsByLink.get(id)! }),
    }),
  );

  function readParts(): void {
    for (const [link, own] of parts) {
      const compose = seenFrom(link);
      const placed: IAutoMoviePhysicalShape[] = listOf(solids, link);
      for (const part of own) {
        for (const shape of source.solids[part] ?? [])
          placed.push({ ...shape, transform: compose(shape.transform) });
      }
    }
  }

  function readBodies(entity: NonNullable<IModelSource["entity"]>): void {
    for (const body of entity.bodies) {
      const placed: IAutoMoviePhysicalShape[] = listOf(solids, body.link);
      for (const shape of body.shapes) placed.push(shape);
    }
  }

  function readForms(): Map<string, IAutoMovieRigForm[]> {
    const own: Map<string, IAutoMovieRigForm[]> = new Map();
    if (!source.forms?.length) return own;
    for (const entry of source.forms) {
      const link: string = tree.frames.has(entry.link) ? entry.link : tree.root;
      listOf(own, link).push(entry.form);
    }
    return own;
  }

  function seenFrom(
    link: string,
  ): (transform: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    const toLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
      tree.frames.get(link)!,
    );
    return AutoMovieGeometryRigidTransform.prepareCompose(toLink);
  }
}

/** The list that a link has so far. */
function listOf<Value>(lists: Map<string, Value[]>, link: string): Value[] {
  let own: Value[] | undefined = lists.get(link);
  if (own === undefined) lists.set(link, (own = []));
  return own;
}
