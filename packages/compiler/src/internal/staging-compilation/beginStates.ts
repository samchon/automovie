import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { ILooseRequest } from "./ILooseRequest";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { handedState } from "./handedState";
import { looseLinks } from "./looseLinks";
import { poseBegun } from "./poseBegun";
import { stateOfRoot } from "./stateOfRoot";
import { tellAt } from "./tellAt";

/**
 * Tell where loose things are and how they move at the second at which they begin together.
 *
 * What was moved by itself before goes on, also from the end of an earlier motion. Anything else is as its body has it at that second: the
 * links behind loose joints at the values of these, and a part of points in the shape that its rig
 * lays, carried along by the root. A link that came off before stays off, and a closed loop
 * of joints that was open when the body began stays open.
 *
 * @param props.known States at that second of what was already moved.
 * @param props.tell Takes the findings, each at its body.
 */
export function beginStates(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly members: readonly ILooseRequest.IMember[];
  readonly second: number;
  readonly known: readonly IState[];
  readonly tell: IPasses["tell"];
}): readonly IState[] {
  const { timed, pieces, members, second, known } = props;
  return members.flatMap(({ part }): readonly IState[] => {
    const before: IState | undefined = known.find((one) => one.part.body === part.body && one.part.loose === part.loose);
    if (before !== undefined) return [before];
    const handed: IState | null = handedState(timed, part, second);
    if (handed !== null) return [handed];
    const tell: IPasses["tell"] = tellAt(props, ["bodies", part.body]);
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = poseBegun(timed, pieces, part.body, second);
    if (!pose.success) pose.errors.forEach(tell);
    // The simulation lays what comes without a state, and tells it.
    if (!pose.success || pose.value === null) return [];
    const root: IState = stateOfRoot(pose.value);
    if (part.loose === null) return [root];

    const { rig } = timed.staging.bodies[part.body]!;
    const loose = rig.rig.loose![part.loose]!;
    if (loose.type === "joints") {
      const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = timed.passes.sweepTree({ rig, pose: pose.value, want: { velocities: true } });
      if (!swept.success) {
        swept.errors.forEach(tell);
        return [];
      }
      const { frames, velocities } = swept.value;
      const links: readonly number[] = looseLinks(rig, part.loose);
      const opened: readonly number[] = timed.staging.bodies[part.body]!.start?.loose?.opened ?? [];
      return [
        {
          ...root,
          part,
          places: Float64Array.from(links.flatMap((link) => [...frames.subarray(7 * link, 7 * link + 7)])),
          speeds: Float64Array.from(links.flatMap((link) => [...velocities!.subarray(6 * link, 6 * link + 6)])),
          ...partedOf(pose.value, links),
          ...(opened.length === 0 ? {} : { opened }),
        },
      ];
    }
    const { position, rotation } = pose.value.root;
    const [vx, vy, vz, wx, wy, wz] = root.speeds as unknown as readonly [number, number, number, number, number, number];
    const places: Float64Array = new Float64Array(loose.rest.length);
    const speeds: Float64Array = new Float64Array(loose.rest.length);
    for (let at: number = 0; at < places.length; at += 3) {
      const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: loose.rest[at]!, y: loose.rest[at + 1]!, z: loose.rest[at + 2]! });
      const place: IAutoMovieVector3 = AutoMovieGeometryVector3.add(position, arm);
      const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        { x: vx, y: vy, z: vz },
        AutoMovieGeometryVector3.cross({ x: wx, y: wy, z: wz }, arm),
        AutoMovieGeometryMath.radians(1),
      );
      places.set([place.x, place.y, place.z], at);
      speeds.set([speed.x, speed.y, speed.z], at);
    }
    return [{ ...root, part, places, speeds }];
  });

  function partedOf(
    { body, values, parted = [] }: IAutoMovieResolvedPose.IBody,
    links: readonly number[],
  ): Pick<IState, "parted"> {
    const off = parted.filter(({ link }) => links.includes(link));
    if (off.length === 0) return {};
    return {
      parted: off.map(({ link }) => {
        const { first, count } = timed.staging.bodies[body]!.rig.links[link]!;
        return { link, values: values.slice(first, first + count) };
      }),
    };
  }
}

type IState = AutoMoviePhysicsLooseSimulation.IState;
