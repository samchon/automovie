import type {
  IAutoMovieModelProducts,
  IAutoMovieRigChannel,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { INumberedRig } from "../rig-pose/INumberedRig";
import { linkTurn } from "../rig-pose/linkTurn";
import { numberRig } from "../rig-pose/numberRig";
import { placeLinks } from "../rig-pose/placeLinks";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { resolveJointMotion } from "../rig-reading/resolveJointMotion";
import type { IRigRoom } from "../rig-room/IRigRoom";
import type { ISwingShare } from "../rig-room/ISwingShare";
import { roomOf } from "../rig-room/roomOf";
import { swingOf } from "../rig-room/swingOf";
import type { IPartBall } from "./IPartBall";

/**
 * Prepare the turn and the limits of one ball joint of a part-model.
 *
 * The rig that a staging poses turns and limits a ball by the same operations. Only the ball and
 * the coordinates that narrow its ranges are numbered, so the size of the model does not count.
 *
 * @param id The joint.
 * @param motion Its motion, whose narrowing coordinates have the names of the compiled model.
 * @param leaders Ids of the joints and channels that narrow its ranges, without the ball itself.
 * @param root Id of the root link, which no joint has.
 * @param jointOf The joint of an id.
 * @param channelOf The channel of an id.
 * @param keyOf The key under which a pose holds a coordinate.
 */
export function preparePartBall(
  id: string,
  motion: IAutoMovieRigJointBall,
  leaders: Iterable<string>,
  root: string,
  jointOf: (id: string) => IAutoMovieModelProducts.IJoint | undefined,
  channelOf: (id: string) => IAutoMovieGeometryPartCompiled.IChannel | undefined,
  keyOf: (of: string, axis: string | null) => string,
): IPartBall {
  // The place of a joint changes neither a turn nor a limit, so all hang side by side.
  const joints: IAutoMovieRigJoint[] = [hang(id, motion)];
  const channels: IAutoMovieRigChannel[] = [];
  for (const leader of leaders) {
    const joint: IAutoMovieModelProducts.IJoint | undefined = jointOf(leader);
    if (joint !== undefined) {
      joints.push(hang(leader, joint.motion ?? resolveJointMotion(joint.axes, true)));
      continue;
    }
    const channel: IAutoMovieGeometryPartCompiled.IChannel | undefined = channelOf(leader);
    if (channel !== undefined)
      channels.push({
        id: leader,
        unit: channel.unit,
        range: channel.range && { least: channel.range[0], most: channel.range[1] },
        rest: channel.rest,
      });
  }
  const rig: INumberedRig = numberRig({
    type: "rig",
    id,
    links: [root, ...joints.map((joint) => joint.child)].map((link) => ({
      id: link,
      mass: null,
      solids: [],
    })),
    joints,
    channels,
  });
  const link: number = rig.links.findIndex((one) => one.id === id);
  const first: number = rig.links[link]!.first;
  const keys: readonly string[] = rig.coordinates.map(({ of, axis }) => keyOf(of, axis));

  return {
    turn: (read) => {
      const frames: Float64Array = new Float64Array(7 * rig.links.length);
      // The root comes first and stands at the origin without a turn.
      frames[6] = 1;
      placeLinks(rig, valuesOf(read), frames, link, link);
      return linkTurn(frames, link);
    },
    exceed: (read) => {
      const values: Float64Array = valuesOf(read);
      const [x, y, twist]: readonly IRigRoom[] = [first, first + 1, first + 2].map(
        (coordinate) => roomOf(rig, coordinate, values),
      );
      const found: IPartBall.IExcess[] = [];
      check("x", values[first]!, x!);
      check("y", values[first + 1]!, y!);
      // The border holds both swings together. One that is out alone is told already.
      if (found.length === 0) {
        const { angle, share }: ISwingShare = swingOf(
          motion,
          { x: x!, y: y! },
          values[first]!,
          values[first + 1]!,
        );
        const most: number = share > 1 ? angle / share : angle;
        if (angle > most + AutoMovieGeometryMath.degrees(UNIT_TOLERANCE))
          found.push({ of: "swing", value: angle, least: 0, most });
      }
      check("twist", values[first + 2]!, twist!);
      return found;

      function check(
        of: IPartBall.IExcess["of"],
        value: number,
        { least, most }: IRigRoom,
      ): void {
        if (value >= least && value <= most) return;
        found.push({ of, value, least, most });
      }
    },
  };

  function hang(child: string, motionOf: IAutoMovieRigJoint["motion"]): IAutoMovieRigJoint {
    return {
      id: child,
      parent: root,
      child,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: motionOf,
    };
  }

  function valuesOf(read: (key: string) => number): Float64Array {
    return Float64Array.from(keys, read);
  }
}
