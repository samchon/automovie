import { AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { DriveStation } from "../human-drive/DriveStation";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";

const zero: Vector = { x: 0, y: 0, z: 0 };

/** The live frame and velocity of a place on a carrier, undefined on a person and on what somebody holds. */
export function rideStation(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  target: IAutoMovieMotionFrameTargetSite | IAutoMovieMotionFrameTargetRoot,
): DriveStation | undefined {
  const { actors, base, declarations, props } = context;
  const id: string | undefined = target.entity;
  if (id === undefined || (target.type === "site" && target.along)) return undefined;
  const name: string | undefined = target.type === "site" ? target.site : undefined;
  if (actors.has(id)) {
    if (name !== undefined && context.rigs.get(id)?.human) return undefined;
    // The root's twist does not carry a sliding seat, a turning pedal or a
    // rocking saddle. Their articulation is read, and a rate that nobody
    // measures stays unknown.
    const articulated: boolean = name !== undefined && (
      snapshot.timing.entities?.some((row) => row.performer === id &&
        (row.clock.channels.length > 0 || row.clock.source.type !== "entity")) === true ||
      snapshot.timing.tracks.some(({ performer, command }) => performer === id &&
        (command.type === "curve" ? command.keys : command.constant).type === "scalar"));
    return (instant) => {
      const actor = base(id, instant);
      if (!actor || name === undefined) return actor;
      const result = goalFrame(context, target, instant, actor);
      if (!result.success) return undefined;
      const root: Frame = result.value;
      if (articulated) return { root, velocity: null, angularVelocity: null };
      const { velocity, angularVelocity } = actor;
      const arm: Vector = V.subtract(root.position, actor.root.position);
      return { root, angularVelocity, velocity: velocity && angularVelocity
        ? V.add(velocity, V.cross(angularVelocity, arm)) : null };
    };
  }
  const prop = declarations.get(id);
  if (!prop || prop.held || prop.mounted || prop.mate || prop.worn || prop.tracks?.length ||
      context.custody?.some((item) => item.prop === id)) return undefined;
  if (name !== undefined && props.drives?.has(id)) return props.drives.station(id, name);
  if (!prop.fixed && !props.drives?.has(id)) return undefined;
  const site: Frame | undefined = name === undefined ? undefined : props.sites.get(id)?.get(name);
  const root: Frame | undefined = name === undefined ? prop.frame : site && Rigid.prepareCompose(prop.frame)(site);
  return root && (() => ({ root, velocity: zero, angularVelocity: zero }));
}
