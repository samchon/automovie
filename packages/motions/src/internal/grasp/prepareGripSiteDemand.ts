import {
  AutoMovieCoreAffordanceArticulation,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { prepareHumanObjectAffordance } from "../object-articulation/prepareHumanObjectAffordance";
import type { IGraspDemand } from "./IGraspDemand";

/**
 * Project an earlier grasp onto a fixed receiving frame or a driven socket.
 * Resolve the receiver once. Its actual action still checks the entire stroke
 * and owns any missing site, travel or support finding.
 */
export function prepareGripSiteDemand(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
  site: string,
  target: IAutoMovieMotionFrameTarget,
  angle?: number,
): IAutoMovieMotionHumanActionContext.Demands | undefined {
  const destinations: IAutoMovieRigidTransform[] = [];
  if (target.type === "world") destinations.push(target.transform);
  else if (target.type === "site" && target.entity !== undefined) {
    const binding = readHumanPropBinding(context, target.entity);
    if (!binding.success) return undefined;
    const reader = binding.value;
    if (reader.prop.motion !== undefined) return undefined;
    if (angle === undefined) {
      const placed = reader.prepareSite?.(target.site)(context.offset);
      if (placed !== undefined) {
        if (!placed.success) return undefined;
        destinations.push(placed.value);
      } else {
        const { rest } = prepareHumanObjectAffordance(reader.prop, target.site);
        if (rest === undefined || rest.rides !== undefined) return undefined;
        destinations.push(
          AutoMovieCoreRigidTransform.prepareCompose(reader.frame(context.offset))(
            {
              position: rest.frame.translation,
              rotation: rest.frame.rotation,
            },
          ),
        );
      }
    } else {
      const { rest, articulated } = prepareHumanObjectAffordance(
        reader.prop,
        target.site,
      );
      const joint: string | undefined = rest?.rides;
      if (joint === undefined || articulated === undefined) return undefined;
      const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ??
        [];
      const state = reader.state?.(context.offset) ?? {};
      const start = AutoMovieCoreAffordanceArticulation.travel(
        sites,
        state,
        joint,
      );
      if (start === null) return undefined;
      const others = Object.fromEntries(Object.entries(state).filter(
        ([id]) => AutoMovieCoreAffordanceArticulation.leader(sites, id) !== joint,
      ));
      const world = AutoMovieCoreRigidTransform.prepareCompose(
        reader.frame(context.offset),
      );
      for (const travel of [start, start + angle / 2, start + angle]) {
        const socket = articulated({ ...others, [joint]: travel });
        if (socket === undefined) return undefined;
        destinations.push(
          world({
            position: socket.frame.translation,
            rotation: socket.frame.rotation,
          }),
        );
      }
    }
  } else return undefined;
  return (grip) => {
    const admitted = grip.tool({ tip: site });
    if (!admitted.success || admitted.value.held === undefined) return [];
    const held = admitted.value.held;
    const contact = held.affordances.find(({ id }) => id === site);
    if (contact === undefined) return [];
    const local = AutoMovieCoreRigidTransform.prepareCompose(held.frame)({
      position: contact.frame.translation,
      rotation: contact.frame.rotation,
    });
    const place = AutoMovieCoreRigidTransform.prepareParent(local);
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool = {
      ...admitted.value,
      tip: local.position,
      axis: AutoMovieCoreQuaternion.rotateVector(local.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      edge: AutoMovieCoreQuaternion.rotateVector(local.rotation, {
        x: 0,
        y: 0,
        z: 1,
      }),
      rolls: false,
      length: context.body.measure.hand,
    };
    return destinations.map((
      destination: IAutoMovieRigidTransform,
    ): IGraspDemand => {
      const frame = place(destination);
      return {
        posture: grip.posture,
        tool,
        frame: { point: frame.position, rotation: frame.rotation },
        back: 0,
        bound: AutoMovieCoreFilmTolerance.SITE,
        ...(angle === undefined ? { attitude: AutoMovieCoreFilmTolerance.SITE_ATTITUDE } : {}),
      };
    });
  };
}
