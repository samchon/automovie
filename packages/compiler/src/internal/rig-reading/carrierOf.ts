import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";

/**
 * Find the link of the rig that carries a link of the model's entity.
 *
 * Both are one, except where a supplied rig holds a link fixed. That one rides the
 * nearest link before it that moves, or the root.
 */
export function carrierOf(
  source: Pick<IModelSource, "entity" | "restLinks">,
  tree: IModelTree,
  name: string,
): ICarrier {
  let link: string = name;
  while (!tree.frames.has(link))
    link =
      source.entity?.rig.bones.find((bone) => bone.bone === link)?.parent ?? tree.root;
  const carrier: IAutoMovieRigidTransform = tree.frames.get(link)!;
  return {
    link,
    frame: AutoMovieGeometryRigidTransform.prepareRelative(carrier)(
      link === name ? carrier : (source.restLinks?.[name] ?? carrier),
    ),
  };
}

/** The link of the rig that a named link of the model belongs to. */
interface ICarrier {
  /** Id of the link in the rig. */
  readonly link: string;

  /** Frame of the named link in it. */
  readonly frame: IAutoMovieRigidTransform;
}
