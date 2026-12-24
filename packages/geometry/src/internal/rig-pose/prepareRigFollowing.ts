import type {
  IAutoMovieRigidTransform,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import type { INumberedRig } from "./INumberedRig";
import type { IPosedRig } from "./IPosedRig";
import type { IRigPoser } from "./IRigPoser";
import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";
import { placeLinks } from "./placeLinks";
import { readJointValues } from "./readJointValues";

/**
 * Let a drawn rig follow another rig of the same body, such as the one that a staging moves.
 *
 * Links with the same id are the same link, and channels with the same id the same channel. The
 * frames of a shared link need not agree: the drawn one keeps the offset that it has at rest from
 * the other one. The values of its joint are read off its place, so the two joints need not have
 * the same axes, and what the drawn rig alone has follows from them.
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
  const channels = lead.rig.coordinates.flatMap(({ of, motion }, number) => {
    if (motion !== "channel") return [];
    const own: number = rig.coordinates.findIndex(
      (one) => one.motion === "channel" && one.of === of,
    );
    return own < 0 ? [] : [{ number, own }];
  });
  const frames: Float64Array = new Float64Array(rest.frames.length);

  return ({ values, frames: moved }) => {
    const held: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map(
      shared.map(({ id, number, offset }) => [
        id,
        AutoMovieGeometryRigidTransform.prepareCompose(frameOf(moved, number))(offset),
      ]),
    );
    frames.set(rest.frames);
    placeLinks(rig, rest.values, frames, 0, rig.links.length - 1, null, held);
    return poser.pose(
      {
        root: null,
        values: [
          ...channels.map(({ number, own }) => valueOf(own, values[number]!)),
          ...shared.flatMap(({ link }) =>
            readJointValues(rig, link, frames).map(([own, value]) => valueOf(own, value)),
          ),
        ],
      },
      held,
    );
  };

  function valueOf(own: number, value: number): IAutoMovieRigPose.IValue {
    const { of, axis } = rig.coordinates[own]!;
    return { coordinate: axis === null ? { of } : { of, axis }, value };
  }
}

function frameOf(frames: ArrayLike<number>, link: number): IAutoMovieRigidTransform {
  return { position: linkPlace(frames, link), rotation: linkTurn(frames, link) };
}
