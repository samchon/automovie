import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { motionFailure } from "../motion/motionFailure";
import type { IRelease } from "../projectile-flight/IRelease";

/** The frame of the released prop in the wrist that carries it, or of the open grip that mimes it. */
export function releaseMaterial(
  context: IGoalContext,
  prior: Reader,
  row: Reader.IAction,
  { from }: Pick<IRelease["props"], "from">,
  side: AutoMovieHumanSide,
  prop: string | undefined,
  start: number,
  time: number,
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  if (prop === undefined) {
    const socket: string = side === "left" ? "gripLeft" : "gripRight";
    const grip = context.rigs.get(row.performer)?.sites.get(socket);
    return grip?.bone === `${side}Hand` ? { success: true, value: grip.frame }
      : motionFailure("motion.release", "reference", socket, "a measured grip on the throwing wrist",
        "The mimed throw has no palm to swing.", ["sides"]);
  }
  const carried = (id: string): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> => heldMaterial(context, row, side, {
    type: "goal", start: row.action, goal: {
      effector: { type: "held", prop: id }, target: { type: "root" },
    },
  }, start, time);
  if (!from) return carried(prop);
  if (!context.props.sites.get(from.prop)?.has(from.point))
    return motionFailure("motion.release", "reference", from.point, "a measured point on " + from.prop,
      "The implement has no such point for the prop to leave.", ["from", "point"]);
  const implement = carried(from.prop);
  if (!implement.success) return implement;
  // The prop rides the implement rigidly until the release.
  const at: Reader.IInstant = { filmSecond: start, side: "right" };
  const owner: ReturnType<Reader["prop"]> = prior.prop(from.prop, at);
  const rider: ReturnType<Reader["prop"]> = prior.prop(prop, at);
  if (!owner.success || !rider.success)
    return motionFailure("motion.release", "reference", prop, "a prop that rides the implement",
      "The prop has no measured place on the implement that throws it.", ["from"]);
  return { success: true, value: Rigid.prepareCompose(implement.value)(Rigid.prepareRelative(owner.value)(rider.value)) };
}
