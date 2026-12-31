import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { sweepTree } from "../tree-sweep/sweepTree";
import type { IDrawnRig } from "./IDrawnRig";

const {
  linkPlace, linkTurn, prepareRigFollowing, prepareRigFollowingDemand, prepareRigPoser, prepareWholeRig,
} = AutoMovieGeometryRigPoseOperations;

/**
 * Let the rig of a model follow the rig that a staging moves.
 *
 * Both may rest in different poses. They are laid on each other in the one of the model: a
 * coordinate that both have takes the value at which the model rests, and any other one its own.
 * A root that the model has no link for stands in the origin of the model. Links that were left
 * out of the staged rig because they only follow lead those of the model too.
 *
 * @param staged The rig of the body.
 * @param skin The rig of the model.
 */
export function prepareDrawnRig(
  staged: IAutoMovieResolvedRig,
  skin: IAutoMovieSkinRig,
): IDrawnRig {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = prepareRigPoser(
    skin,
  );
  const { links, coordinates } = poser.rig;
  const { frames: standing, values: still } = poser.rest;
  const whole: AutoMovieGeometryRigPoseOperations.IWholeRig = prepareWholeRig(
    staged,
  );
  const own: number = links.findIndex(({ id }) => id === staged.links[0]!.id);
  const root: IAutoMovieRigidTransform = own < 0
    ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
    : { position: linkPlace(standing, own), rotation: linkTurn(standing, own) };
  const lay = (
    known: Float64Array,
  ): AutoMovieGeometryRigPoseOperations.IPosedRig => {
    const values: Float64Array = whole.values(known);
    return {
      values,
      frames: sweepTree({
        rig: whole.rig,
        want: {},
        pose: { body: 0, root, values, velocity: null, rates: null },
      }).value!.frames,
    };
  };
  const indices = new Map<string, Map<string | null, number>>();
  coordinates.forEach(({ of, axis }, index) => {
    let row = indices.get(of);
    if (!row) {
      row = new Map();
      indices.set(of, row);
    }
    if (!row.has(axis)) row.set(axis, index);
  });
  const resting = Float64Array.from(staged.coordinates, ({ of, axis, rest }) => {
    const same = indices.get(of)?.get(axis);
    return same === undefined ? rest : still[same]!;
  });
  const rest: AutoMovieGeometryRigPoseOperations.IPosedRig = lay(resting);
  const lead: IDrawnRig["follow"] = prepareRigFollowing(poser, {
    rig: whole.rig,
    rest,
  });

  const numbers: ReadonlyMap<string, number> = new Map(
    staged.links.map(({ id }, number) => [id, number]),
  );
  const carriers: Int32Array = new Int32Array(links.length);
  // A parent stands before what it carries.
  links.forEach(({ id, parent }, link): void => {
    carriers[link] = numbers.get(id) ?? (parent < 0 ? 0 : carriers[parent]!);
  });
  /** Number of the first coordinate that was left out of the staged rig. */
  const added: number = staged.whole?.first.coordinate ?? Infinity;
  // Only a skin that is held asks for it, so whoever just draws the rig never prepares it.
  let demand: ReturnType<typeof prepareRigFollowingDemand> | undefined;
  return {
    poser,
    root,
    rest,
    carriers,
    pose: (values) => lead(lay(values)),
    movers: (read) => {
      demand ??= prepareRigFollowingDemand(poser, { rig: whole.rig }, skin);
      // One that was left out takes its value from leaders alone. All of them count for each.
      const found: ReadonlySet<number> = new Set(
        demand(read).flatMap((one) => one < added ? [one] : whole.leaders),
      );
      return [...found].sort((a, b) => a - b);
    },
    follow: (posed) => lead(whole.read(posed)),
  };
}
