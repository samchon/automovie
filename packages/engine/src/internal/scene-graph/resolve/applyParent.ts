import {
  IAutoMovieMatrix4,
  IAutoMovieParentDriver,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieEngineMatrix4 } from "../../../math/AutoMovieEngineMatrix4";
import { readWorld } from "./readWorld";
import { recompose } from "./recompose";

/**
 * Give the owner the parent's world translation, rotation or scale, as flagged.
 *
 * Unflagged components keep the owner's own values, and the owner subtree
 * recomposes.
 */
export function applyParent(
  d: IAutoMovieParentDriver,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): void {
  const own: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(readWorld(world, d.owner, "parent owner"));
  const par: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(
      readWorld(world, d.parent, "parent parent"),
    );
  world.set(
    d.owner,
    AutoMovieEngineMatrix4.compose(
      d.translation ? par.position : own.position,
      d.rotation ? par.rotation : own.rotation,
      d.scale ? par.scale : own.scale,
    ),
  );
  recompose(d.owner, world, localById, childrenById);
}
