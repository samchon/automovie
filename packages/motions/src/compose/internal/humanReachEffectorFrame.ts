import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";
import { prepareLiveHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import { HUMAN_REACH_IDENTITY } from "./HUMAN_REACH_IDENTITY";
import { HUMAN_REACH_OPPOSED } from "./HUMAN_REACH_OPPOSED";
import { HUMAN_REACH_ORIGIN } from "./HUMAN_REACH_ORIGIN";
import { humanReachTrajectoryPartner } from "./humanReachTrajectoryPartner";
import { humanReachTrajectoryTracked } from "./humanReachTrajectoryTracked";

/** Bind the observed prop's entry geometry for the nominal reach. */
export function prepareHumanReachObservation(
  context: IAutoMovieMotionHumanActionContext,
  entity: string,
): IAutoMovieMotionHumanActionContext {
  const time: number = context.offset;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(entity);
  const frame: () => IAutoMovieRigidTransform = prepareFirstHumanBinding(
    () => prop.frame(time),
  );
  const prepareSite: IAutoMovieMotionHumanPropReader["prepareSite"] =
    prop.prepareSite?.bind(prop);
  const sites: Map<string, () => IAutoMovieRigidTransform> = new Map();
  const read: IAutoMovieMotionHumanPropReader = {
    ...prop,
    frame,
    ...(prepareSite === undefined
      ? {}
      : {
          prepareSite(id: string): () => IAutoMovieRigidTransform {
            let site: (() => IAutoMovieRigidTransform) | undefined =
              sites.get(id);
            if (site === undefined) {
              const at: (t: number) => IAutoMovieRigidTransform = prepareSite(id);
              site = prepareFirstHumanBinding(() => at(time));
              sites.set(id, site);
            }
            return site;
          },
        }),
  };
  return {
    ...context,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === entity ? read : context.prop(subject),
  };
}

/*
 * The effector frame of a goal at a second on the posture so far there: the
 * target read live at that second or frozen at the hold's opening, a partner
 * read a reaction delay earlier until the contact instant, composed with the
 * goal's offset, turned to oppose a contact, and moved back along the approach
 * by the read's distance.
 */
export function prepareHumanReachEffectorFrame(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieRigidTransform {
  const goal: IAutoMovieMotionHumanEffectorGoal = props.goal;
  const live: boolean =
    goal.track === undefined
      ? humanReachTrajectoryTracked(context, goal.target)
      : goal.track === "live";
  const partner: string | undefined = humanReachTrajectoryPartner(
    context,
    goal.target,
  );
  const reaction: IAutoMovieMotionHumanVariation.IReacted | undefined =
    partner === undefined || !live || goal.delay !== undefined
      ? undefined
      : AutoMovieMotionHumanVariation.reaction(context, { stimulus: partner });
  if (reaction !== undefined) props.variations.push(...reaction.uses);
  const delay: number =
    partner === undefined || !live
      ? 0
      : (goal.delay ?? reaction?.delay ?? 0);
  const contact: boolean =
    (goal.align ?? (goal.target.type === "site" ? "contact" : "frame")) ===
    "contact";
  const approach: IAutoMovieVector3 = goal.approach ?? { x: 0, y: -1, z: 0 };
  // The effector's frame in the target's, bound once: the goal's offset, the
  // contact's half turn and the setback along the approach composed in the
  // target's own frame, so a read is one rigid product with the target's
  // frame at its second, as MoveIt binds an attached body's pose in its
  // link's frame and updates only the product (moveit2 5399d2990c18,
  // `moveit_core/robot_state/src/attached_body.cpp`,
  // `AttachedBody::computeTransform`).
  const turn: IAutoMovieQuaternion = goal.offset?.rotation ?? HUMAN_REACH_IDENTITY;
  const local: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      goal.offset?.position ?? HUMAN_REACH_ORIGIN,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(turn, approach),
        props.back,
      ),
    ),
    rotation: contact
      ? AutoMovieEngineQuaternion.multiply(turn, HUMAN_REACH_OPPOSED)
      : turn,
  };
  const contactTime: number = context.offset + props.contact;
  const target: ReturnType<typeof prepareLiveHumanFrame> = prepareLiveHumanFrame(
    context,
    goal.target,
    delay > 0 ? (film: number): number => (film < contactTime ? delay : 0) : undefined,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieRigidTransform => {
    const read: number = live ? t : props.opening;
    const frame: IAutoMovieRigidTransform = target.at(
      (): IAutoMovieMotionHumanPosture => posture,
      read,
    );
    return {
      position: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, local.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(frame.rotation, local.rotation),
      ),
    };
  };
}
