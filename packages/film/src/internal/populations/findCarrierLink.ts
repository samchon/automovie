import type { IAutoMovieFilmView, IAutoMovieModelPlace } from "@automovie/interface";

import type { IStagedScene } from "../staged/IStagedScene";
import { carrySite } from "../staged/carrySite";

/**
 * Find the link of a staged body with which a seat on its placement, or a riding place
 * on it, goes.
 *
 * @param path Path of the placement that the body stands for.
 * @param place The affordance or port that holds the seat, or null for one that goes with the root.
 * @returns The ids, or null when no body or more than one stands for the placement, since
 *   the one that carries the seat could then change during the shot.
 */
export function findCarrierLink(
  scene: Pick<IStagedScene, "motion" | "names" | "placed">,
  path: readonly string[],
  place: Pick<IAutoMovieModelPlace, "id" | "surface"> | null,
): Pick<IAutoMovieFilmView.ICarrier, "body" | "link"> | null {
  const key: string = JSON.stringify(path);
  const [body, ...others] = [...scene.placed].flatMap(([id, placement]): readonly string[] =>
    JSON.stringify(placement.path) === key ? [id] : []);
  const number: number | undefined =
    body === undefined || others.length > 0 ? undefined : scene.names.bodies.get(body);
  if (body === undefined || number === undefined) return null;
  // A seat that the rig does not know goes with the root, as `movedPlacements` poses it.
  const link: number = (place && carrySite(scene, number, place))?.link ?? 0;
  return { body, link: scene.motion.bodies[number]!.rig.links[link]!.id };
}
