import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanCollidersLowest } from "../collider-placement/bounds/prepareHumanCollidersLowest";
import { prepareSupportContactPoints } from "../support-contacts/prepareSupportContactPoints";
import { supportContactOnFloor } from "../support-contacts/supportContactOnFloor";
import type { IPrepareSupportKeyPreferredAnchor as IPreferredAnchorsItem } from "./IPrepareSupportKeyPreferredAnchor";

/**
 * A stance's preferred posture: its stated posture (`prefer`) over the key
 * before it, turned by the stance's turn and rested on the floor by its
 * lowest collider and moved across the floor so its contacts that already
 * have a place lie over them, a seed the fit then places by what bears; the
 * posture the body entered with when the stance states none.
 * @param body The body.
 * @param base The posture the body entered with, by its joint angles.
 * @param stance The stance.
 * @returns The reader, of the key before and of each contact's place, world
 * metres, or null for one without, none placed when absent: the posture.
 */
export function prepareSupportKeyPreferred(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanPosture,
  stance: Omit<IAutoMovieMotionHumanSupport.IStance, "prefer"> & {
    prefer?: IAutoMovieMotionHumanLieDown.IPose;
  },
): (
  from: IAutoMovieMotionHumanPosture,
  place?: (
    c: IAutoMovieMotionHumanSupport.IContact,
  ) => IAutoMovieVector3 | null,
) => IAutoMovieMotionHumanPosture {
  const preferred: IAutoMovieMotionHumanLieDown.IPose | undefined =
    stance.prefer;
  if (preferred === undefined) return (): IAutoMovieMotionHumanPosture => base;
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const lowest: ReturnType<typeof prepareHumanCollidersLowest> =
    prepareHumanCollidersLowest(body);
  const shape: Omit<IAutoMovieMotionHumanPosture, "root"> = {
    yaw: base.yaw + (stance.turn ?? 0),
    pitch: preferred.pitch,
    roll: preferred.roll,
    // A stated posture is a whole one: what it leaves unstated hangs as the
    // body's relaxed arms (`stand.relaxed`), not as the entry held it.
    joints: {
      ...base.joints,
      ...body.relaxed,
      ...preferred.joints,
    },
    limbs: {},
  };
  return (
    from: IAutoMovieMotionHumanPosture,
    place: (
      c: IAutoMovieMotionHumanSupport.IContact,
    ) => IAutoMovieVector3 | null = (): null => null,
  ): IAutoMovieMotionHumanPosture => {
    const anchors: IPreferredAnchorsItem[] = stance.contacts.flatMap(
      (c: IAutoMovieMotionHumanSupport.IContact): IPreferredAnchorsItem[] => {
        const at: IAutoMovieVector3 | null = place(c);
        return at === null ? [] : [{ contact: c, at }];
      },
    );
    const turned: IAutoMovieMotionHumanPosture = { ...shape, root: from.root };
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    prepareSupportContactPoints(body, anchors)(turned).forEach(
      (now: IAutoMovieVector3, i: number): void => {
        const { at }: IPreferredAnchorsItem = anchors[i]!;
        dx += (at.x - now.x) / anchors.length;
        if (at.y > 0) dy += (at.y - now.y) / anchors.length;
        dz += (at.z - now.z) / anchors.length;
      },
    );
    const keyed: IAutoMovieMotionHumanPosture = {
      ...turned,
      root: {
        x: turned.root.x + dx,
        y: turned.root.y + dy,
        z: turned.root.z + dz,
      },
    };
    const low: number = lowest(bonesOf(resolve(keyed).pose));
    const grounded: boolean = stance.contacts.some(
      (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
        supportContactOnFloor(place(c)),
    );
    return {
      ...keyed,
      root: {
        ...keyed.root,
        y: keyed.root.y - (grounded ? low : Math.min(0, low)),
      },
    };
  };
}
