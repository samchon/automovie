import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanHand } from "../../posture/internal/HumanHand";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingHeldFrame } from "../../striking/internal/StrikingHeldFrame";
import { StrikingHeldGoal } from "../../striking/internal/StrikingHeldGoal";
import { prepareHumanHeldGrasped } from "../../compose/internal/prepareHumanHeldGrasped";

/*
 * A grip judged by what the performer's next action on the prop will do with it
 * (`IAutoMovieMotionHumanActionContext.prepareDemands`): the grip a candidate grasp would take, as
 * that action reads it, and each pose the action demands as a key the grasp
 * must also hold (`HumanGrasp.reachable`), judged as the action judges the
 * pose. The goal posture is planned first and the grasp chosen for it
 * (Rosenbaum, Meulenbroek, Vaughan and Jansen 2001, posture-based motion
 * planning; the end-state comfort effect follows from it): the next action's
 * goal pose is a constraint on the grasp, as task-oriented grasp and
 * pick-and-place planners take it, and a transition between two modes of
 * contact must be feasible in both (Hauser and Ng-Thow-Hing 2011).
 */
export namespace HumanGraspDemand {
  /*
   * The grip a candidate grasp would take on a prop, as an action asked for its
   * demands reads it: the prop rigid in the hand the arm shows for the
   * candidate, read as a held tool (`StrikingHeld.read`), with the posture the
   * grasping action leaves the body in.
   * Parameter context: The grasping action's context.
   * Parameter prop: The prop.
   * Parameter side: The hand.
   * Parameter posture: The posture the grasping action leaves the body in with that
   * grasp.
   * Parameter closure: The prop's world frame at closure, or the entry frame when
   * omitted.
   * Returns: For the hand the arm shows for a candidate grasp, the grip.
   */
  export function prepareGrip(
    context: Pick<IAutoMovieMotionHumanActionContext, GripContext>,
    prop: string,
    side: AutoMovieHumanSide,
    posture: IAutoMovieMotionHumanPosture,
    closure?: IAutoMovieRigidTransform,
  ): (
    shown: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanActionLaw.IGrip {
    const held: IAutoMovieMotionHumanPropReader = context.prop(prop);
    const world: IAutoMovieRigidTransform =
      closure ?? held.frame(context.offset);
    const affordances: readonly IAutoMovieAffordance[] =
      held.prop.affordances ?? [];
    const grasp: ReturnType<typeof prepareHumanHeldGrasped> =
      prepareHumanHeldGrasped(context.body, side, prop, world, affordances);
    return (
      shown: IAutoMovieMotionHumanHand.IWrist,
    ): IAutoMovieMotionHumanActionLaw.IGrip => {
      const grasped: IAutoMovieMotionHumanHeld.IHeld = grasp(shown);
      return {
        prop,
        side,
        tool: (
          points: IAutoMovieMotionHumanStrikingHeld.IPoints,
        ): IAutoMovieMotionHumanStrikingHeld.ITool =>
          StrikingHeldFrame.read(grasped, points),
        posture,
      };
    };
  }

  /*
   * A demanded pose as a key of the grasp's choice, fitted and judged as the
   * demanding action fits and judges its pose (`StrikingRoll.miss`): its own
   * goal for the held tool (`StrikingHeld.goal`), the elbow at the place of
   * least joint strain the fit itself finds, on its own arm solution rather
   * than the grasp's, on the demanded posture with the other limbs it shows (a
   * support hand, which the posture resolver couples with the arm); judged by
   * how far the tool strays from the frame (`StrikingHeld.strayed`), never
   * below a stray the demand proved before any search, within the action's own
   * bound.
   * Parameter body: The body.
   * Parameter side: The hand of every demand's tool: a law reads its tool from
   * the grip it is given (`prepareGrip`'s `tool`), which holds that grip's
   * hand, and a use's tool is read in the use's own hand.
   * Returns: For a demanded pose, the key.
   */
  export function prepareKey(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    demand: IAutoMovieMotionHumanActionLaw.IDemand,
  ) => IAutoMovieMotionHumanGrasp.IKey {
    const hand: number = AutoMovieEngineBoneIndex[`${side}Hand`];
    const socket: IAutoMovieVector3 = HumanHand.prepareOffset(
      body,
      side,
      "grip",
    )().point;
    const point: ReturnType<typeof HumanHand.preparePoint> =
      HumanHand.preparePoint(body, side, "grip");
    const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(body, side);
    return (
      demand: IAutoMovieMotionHumanActionLaw.IDemand,
    ): IAutoMovieMotionHumanGrasp.IKey => {
      const wrist: IAutoMovieMotionHumanHand.IWrist = {
        point: AutoMovieEngineVector3.subtract(
          demand.frame.point,
          AutoMovieEngineQuaternion.rotateVector(
            demand.frame.rotation,
            socket,
          ),
        ),
        rotation: demand.frame.rotation,
      };

      // The hanging arm's elbow, only the fallback of a fit that finds no
      // legal swivel: the goal leaves the elbow to the body.
      const bend: IAutoMovieVector3 = hang(demand.posture);
      const strayed: ReturnType<typeof StrikingHeld.prepareStrayed> =
        StrikingHeld.prepareStrayed(demand.tool, demand.back);
      return {
        posture: demand.posture,
        wrist,
        bend,
        goal: StrikingHeldGoal.prepare({ body }, demand.tool, demand.back)(
          demand.frame,
          bend,
        ),
        reference: false,
        judge: (bones: IAutoMovieResolvedBones): number =>
          Math.max(
            demand.least ?? 0,
            strayed(
              {
                point: point(bones),
                rotation: bones[hand]!.worldRotation,
              },
              demand.frame,
            ),
          ),
        bound: demand.bound,
      };
    };
  }
}

/*
 * The alternatives of `GripContext`'s site.
 */
type GripContext = "body" | "prop" | "offset";
