import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { sweepTree } from "../tree-sweep/sweepTree";
import type { IDrawnRig } from "./IDrawnRig";

const { linkPlace, linkTurn, prepareRigFollowing, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;

/**
 * Let the rig of a model follow the rig that a staging moves.
 *
 * Both may rest in different poses. They are laid on each other in the one of the model: a
 * coordinate that both have takes the value at which the model rests, and any other one its own.
 * A root that the model has no link for stands in the origin of the model.
 *
 * @param staged The rig of the body.
 * @param skin The rig of the model.
 */
export function prepareDrawnRig(
  staged: IAutoMovieResolvedRig,
  skin: IAutoMovieSkinRig,
): IDrawnRig {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = prepareRigPoser(skin);
  const { links, coordinates } = poser.rig;
  const { frames: standing, values: still } = poser.rest;
  const own: number = links.findIndex(({ id }) => id === staged.links[0]!.id);
  const root: IAutoMovieRigidTransform = own < 0
    ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
    : { position: linkPlace(standing, own), rotation: linkTurn(standing, own) };
  const framesOf = (values: Float64Array): Float64Array =>
    sweepTree({
      rig: staged,
      want: {},
      pose: { body: 0, root, values, velocity: null, rates: null },
    }).value!.frames;
  const resting: Float64Array = Float64Array.from(staged.coordinates, ({ of, axis, rest }) => {
    const same: number = coordinates.findIndex((one) => one.of === of && one.axis === axis);
    return same < 0 ? rest : still[same]!;
  });
  const rest: AutoMovieGeometryRigPoseOperations.IPosedRig = { values: resting, frames: framesOf(resting) };
  const follow: IDrawnRig["follow"] = prepareRigFollowing(poser, { rig: staged, rest });

  const numbers: ReadonlyMap<string, number> = new Map(
    staged.links.map(({ id }, number) => [id, number]),
  );
  const carriers: Int32Array = new Int32Array(links.length);
  // A parent stands before what it carries.
  links.forEach(({ id, parent }, link): void => {
    carriers[link] = numbers.get(id) ?? (parent < 0 ? 0 : carriers[parent]!);
  });
  return {
    poser, root, rest, carriers, follow,
    pose: (values) => follow({ values, frames: framesOf(values) }),
  };
}
