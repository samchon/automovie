import type {
  IAutoMovieActionTarget,
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
  IAutoMovieGestureAction,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieReachAction,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMotionClip } from "../../motion/AutoMovieEngineMotionClip";
import { prepareActorPointInModelSpace } from "./actorPointInModelSpace";

/*
 * Synthesize native point, strike and reach arm targets for one actor action.
 * The selected gesture branch already admitted its rig; a reach retains its
 * original missing-rig refusal. Borrowed geometry and clinical mappings remain
 * live because target/frame callbacks can change them between samples. Live
 * target/actor-frame reads, absolute sample times and every target's original
 * candidate/ROM decisions remain live. No callback enters the clip.
 */
export function synthesizeActorReach(props: IProps): IAutoMovieMotion | null {
  const ctx: IAutoMovieActorContext = props.ctx;
  if (props.kind === "reach" && ctx.rig === undefined) return null;

  const aimed: IAutoMovieActionTarget | undefined =
    props.kind === "reach" ? props.action.to : props.action.at;
  if (aimed === undefined) return null;
  const target: (t: number) => IAutoMovieVector3 | null =
    props.prepareTarget(aimed);
  const start: number = props.action.start;
  const world: IAutoMovieVector3 | null = target(start);
  if (world === null) return null;

  const duration: number =
    props.kind === "reach"
      ? props.action.duration === "auto"
        ? 0.6
        : props.action.duration
      : props.duration;

  const rig: NonNullable<IAutoMovieActorContext["rig"]> = ctx.rig!;
  const hand: IAutoMovieReachAction["hand"] =
    props.kind === "reach" ? props.action.hand : "right";
  if (
    aimed.kind === "bone" ||
    (props.actorFrame?.(start) ?? null) !== null
  ) {
    const bake: typeof AutoMovieEngineMotionClip.createDynamicActorExtendClip =
      props.kind === "strike"
        ? AutoMovieEngineMotionClip.createDynamicActorJabClip
        : AutoMovieEngineMotionClip.createDynamicActorExtendClip;
    return bake({
      id: `${props.actor}:${props.kind}`,
      skeleton: ctx.skeleton,
      duration,
      poseAt: (local: number): IAutoMoviePose | null => {
        const t: number = start + local;
        const point: IAutoMovieVector3 | null = target(t);
        return point === null
          ? null
          : AutoMovieEngineKinematics.reachPose(
              rig,
              hand,
              prepareActorPointInModelSpace(props.frame(t))(point),
              ctx.restFrames,
            );
      },
    });
  }

  const pose: IAutoMoviePose | null = AutoMovieEngineKinematics.reachPose(
    rig,
    hand,
    prepareActorPointInModelSpace(props.staticFrame)(world),
    ctx.restFrames,
  );
  if (pose === null) return null;

  return props.kind === "strike"
    ? AutoMovieEngineMotionClip.createActorJabClip(
        `${props.actor}:strike`,
        ctx.skeleton,
        pose,
        duration,
      )
    : AutoMovieEngineMotionClip.createActorExtendClip(
        `${props.actor}:${props.kind}`,
        ctx.skeleton,
        pose,
        duration,
      );
}

/*
 * Current staged/live target and frame readers borrowed from one actor action.
 */
interface IContext {
  /*
   * Actual actor identity and resumed context of this action.
   */
  actor: string;
  ctx: IAutoMovieActorContext;

  /*
   * The original action's rigid staged frame.
   */
  staticFrame: IAutoMovieActorWorldFrame;

  /*
   * Prepares a target among the action's staged nodes for its place at a film
   * second, read at every original sample.
   */
  prepareTarget: (
    target: IAutoMovieActionTarget,
  ) => (t: number) => IAutoMovieVector3 | null;

  /*
   * Rigid actor frame at a film second; read only after a sample's target
   * resolves.
   */
  frame: (t: number) => IAutoMovieActorWorldFrame;

  /*
   * This actor's own live frame at a film second, the dynamic-path admission;
   * bones short-circuit it as before.
   */
  actorFrame?: (t: number) => IAutoMovieActorWorldFrame | null;
}

/*
 * Gesture duration is read before target resolution; reaches read it afterward.
 */
type IProps = IGestureProps | IReachProps;

/*
 * A pointing or striking gesture, whose duration is already read.
 */
interface IGestureProps extends IContext {
  kind: "point" | "strike";
  action: IAutoMovieGestureAction;
  duration: number;
}

/*
 * A reach, whose duration is read after target resolution.
 */
interface IReachProps extends IContext {
  kind: "reach";
  action: IAutoMovieReachAction;
}
