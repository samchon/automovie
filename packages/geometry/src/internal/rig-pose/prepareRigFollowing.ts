import type {
  IAutoMovieRigPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import type { INumberedRig } from "./INumberedRig";
import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";
import { listRigFollowers } from "./listRigFollowers";
import { placeLinks } from "./placeLinks";
import { prepareJointValues } from "./prepareJointValues";

/**
 * Let a drawn rig follow another rig of the same body, such as the one that a staging moves.
 *
 * Links with the same id are the same link, and channels with the same id the same channel. The
 * frames of a shared link need not agree: the drawn one keeps the offset that it has at rest from
 * the other one. The values of its joint are read off its place, so the two joints need not have
 * the same axes, and what the drawn rig alone has follows from them.
 *
 * A shared link stands where the other rig puts it. The exception is one whose joint turns or
 * slides here by an axis that follows others and that the other rig does not have, such as a jaw
 * which one rig only opens and the other one also pushes aside by a channel. It is placed by its
 * values, the read ones with the followed one, and so is every link that hangs on it.
 *
 * @param lead The other rig with its places at rest, where the drawn one rests, both in the frame
 *   of the model.
 * @returns What poses the drawn rig from a pose of the other one in that same frame.
 */
export function prepareRigFollowing(
  poser: IRigPoser,
  lead: { readonly rig: Pick<INumberedRig, "links" | "coordinates">; readonly rest: Pick<IPosedRig, "frames"> },
): (posed: IPosedRig) => IPosedRig {
  const { rig, rest } = poser;
  const numbers: ReadonlyMap<string, number> = new Map(
    lead.rig.links.map(({ id }, index) => [id, index]),
  );
  const shared = rig.links.flatMap(({ id }, link) => {
    const number: number | undefined = numbers.get(id);
    if (number === undefined) return [];
    const offset: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(
      frameOf(lead.rest.frames, number),
    )(frameOf(rest.frames, link));
    return [{ id, link, number, offset }];
  });
  const order = listRigFollowers(rig, new Set());
  const valuesOf = prepareJointValues(rig, order);
  // Fixed links still carry their shared frames, but readJoint returns
  // no coordinates for them or the root.
  const joints: number[] = [];
  for (const { link } of shared) {
    const { parent, first } = rig.links[link]!;
    if (parent >= 0 && first >= 0) joints.push(link);
  }
  const own: ReadonlySet<number> = listOwnPlaced();
  const rigChannelIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < rig.coordinates.length; ++i) {
    const one = rig.coordinates[i]!;
    if (one.motion === "channel" && !rigChannelIndex.has(one.of))
      rigChannelIndex.set(one.of, i);
  }
  const channels = lead.rig.coordinates.flatMap(({ of, motion }, number) => {
    if (motion !== "channel") return [];
    const same: number | undefined = rigChannelIndex.get(of);
    return same === undefined ? [] : [{ number, same }];
  });
  const frames: Float64Array = new Float64Array(rest.frames.length);

  return ({ values, frames: moved }) => {
    const led = new Map<string, IAutoMovieRigidTransform>();
    for (const { id, number, offset } of shared)
      led.set(id, AutoMovieGeometryRigidTransform.prepareCompose(frameOf(moved, number))(offset));
    frames.set(rest.frames);
    placeLinks(
      rig,
      rest.values,
      frames,
      0,
      rig.links.length - 1,
      null,
      led,
    );
    for (const link of own) led.delete(rig.links[link]!.id);
    const stated: IAutoMovieRigPose.IValue[] = [];
    for (const { number, same } of channels)
      stated.push(valueOf(same, values[number]!));
    for (const link of joints)
      for (const [number, value] of valuesOf(link, frames))
        stated.push(valueOf(number, value));
    return poser.pose({ root: null, values: stated }, led);
  };

  /** The links that this rig places by its own values, with all that hang on them. */
  function listOwnPlaced(): ReadonlySet<number> {
    const found: Set<number> = new Set();
    const followers = new Set(order);
    const leadCoords: Map<string, Set<string | null>> = new Map();
    for (const { of, axis } of lead.rig.coordinates) {
      let axes: Set<string | null> | undefined = leadCoords.get(of);
      if (!axes) {
        axes = new Set();
        leadCoords.set(of, axes);
      }
      axes.add(axis);
    }
    rig.links.forEach(({ parent, first, count }, link): void => {
      if (found.has(parent)) {
        found.add(link);
        return;
      }
      for (let i: number = 0; i < count; ++i) {
        if (!followers.has(first + i)) continue;
        const { of, axis } = rig.coordinates[first + i]!;
        if (!leadCoords.get(of)?.has(axis)) {
          found.add(link);
          return;
        }
      }
    });
    return found;
  }

  function valueOf(number: number, value: number): IAutoMovieRigPose.IValue {
    const { of, axis } = rig.coordinates[number]!;
    return { coordinate: axis === null ? { of } : { of, axis }, value };
  }
}

function frameOf(
  frames: ArrayLike<number>,
  link: number,
): IAutoMovieRigidTransform {
  return {
    position: linkPlace(frames, link),
    rotation: linkTurn(frames, link),
  };
}
