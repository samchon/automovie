import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSurface,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanRangeLimit } from "../../compose/internal/AutoMovieMotionHumanRange";
import { motionHumanFootRelax } from "../../compose/internal/motionHumanFootRelax";
import { HumanSurfaceGlide } from "./HumanSurfaceGlide";
import { pivotSurfaceFoot } from "./pivotSurfaceFoot";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFootRelaxLoad } from "../../compose/internal/motionHumanFootRelax";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanFootPitch } from "../../posture/internal/HumanFoot";

/*
 * One ice glide with fitted runner edges, an optional step, or a low curling
 * delivery. The bilateral glide owns path, speed, entry and stopping. Ice
 * footwork owns each foot's support window and the point which a shoe or blade
 * rotates around. Instrumented short-track turns distinguish stroke phases (van
 * der Kruk et al., 2018, https://doi.org/10.1080/14763141.2018.1441898).
 * Curling delivery uses a loaded flat leading shoe and a trailing forefoot as
 * described by Hua et al. (2025, Figure 2,
 * https://doi.org/10.3389/fnhum.2025.1587118).
 */
export namespace HumanIceGlide {
  /*
   * Admit a skate's own requests before its glide is planned: an edge within a
   * right angle either way, and a step whose window opens at or after the start
   * and closes within the glide (its `duration`, the glide's length), whose
   * offset lies within a leg's length and whose clearance is above 0 and within
   * it.
   * Parameter params: The skate's requests.
   * Parameter measure: The body's leg lengths.
   * When a request lies outside its range.
   */
  export function admit(
    params: Pick<
      IAutoMovieMotionHumanSurface.ISkateParams,
      "edge" | "step" | "duration"
    >,
    measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">,
  ): void {
    const { edge, step } = params;
    if (edge !== undefined)
      AutoMovieMotionHumanRefusal.Bound.within("edge.degrees", edge.degrees, -90, 90, "deg");
    if (step === undefined) return;
    AutoMovieMotionHumanRefusal.Bound.least("step.window.start", step.window.start, 0, "s");
    AutoMovieMotionHumanRefusal.Bound.within(
      "step.window.end",
      step.window.end,
      step.window.start,
      params.duration,
      "s",
      "minimum",
    );
    const span: number = measure.thigh + measure.shank;
    AutoMovieMotionHumanRefusal.Bound.within("step.offset.x", step.offset.x, -span, span, "m");
    AutoMovieMotionHumanRefusal.Bound.within("step.offset.z", step.offset.z, -span, span, "m");
    AutoMovieMotionHumanRefusal.Bound.within(
      "step.clearance",
      step.clearance,
      0,
      span,
      "m",
      "minimum",
    );
  }
  /*
   * Add the registered skate's blade work to the shared glide path.
   * Parameter context: The skating route, selected blade edges and optional step.
   * Returns: A glide with the actual edge goals and new step events.
   */
  export function skate(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISkateParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const { edge, step }: IAutoMovieMotionHumanSurface.ISkateParams =
      context.params;
    admit(context.params, context.body.measure);
    const base: IAutoMovieMotionHumanActionPlan =
      HumanSurfaceGlide.plan(context);
    if (edge === undefined && step === undefined) return base;
    const grazing: number =
      step === undefined
        ? 0
        : ((step.window.end - step.window.start) *
            Math.asin(Math.min(1, HUMAN_FOOT_BEARING / step.clearance))) /
          Math.PI;
    const released: number =
      ((step?.window.start ?? 0) + grazing) / base.duration;
    const acquired: number =
      ((step?.window.end ?? 0) - grazing) / base.duration;
    return {
      ...base,
      events:
        step === undefined
          ? base.events
          : [
              ...base.events,
              { name: "bladeRelease", share: released },
              { name: "bladeAcquire", share: acquired },
            ].sort(
              (
                left: IAutoMovieMotionEvent,
                right: IAutoMovieMotionEvent,
              ): number => left.share - right.share,
            ),
      contacts:
        step === undefined
          ? base.contacts
          : base.contacts.flatMap(
              (
                contact: IAutoMovieMotionHumanContactWindow,
              ): IAutoMovieMotionHumanContactWindow[] =>
                contact.part === `${step.side}Foot` && contact.kind === "bear"
                  ? [
                      { ...contact, to: released },
                      { ...contact, from: acquired },
                    ]
                  : [contact],
            ),
      posture: (at: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = base.posture(at);
        const share: number = Math.min(1, Math.max(0, at / base.duration));
        const cant: number =
          edge === undefined
            ? 0
            : edge.degrees *
              AutoMovieEngineMotionSampling.minimumJerkShare(
                share / HumanSurfaceGlide.ACQUIRE,
              ) *
              (context.params.stop === true
                ? 1 -
                  AutoMovieEngineMotionSampling.minimumJerkShare(
                    (share - 1 + HumanSurfaceGlide.BRAKE) /
                      HumanSurfaceGlide.BRAKE,
                  )
                : 1);
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...posture.limbs,
        };
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...posture.joints,
        };
        for (const side of SIDES) {
          const id: AutoMovieHumanLimb = `${side}Leg`;
          const goal: IAutoMovieHumanLimbGoal = limbs[id]!;
          const canted: IAutoMovieHumanLimbGoal =
            edge === undefined
              ? goal
              : pivotSurfaceFoot(goal, edge.pivots[side], FORWARD, cant);
          if (step === undefined || side !== step.side) {
            limbs[id] = canted;
            continue;
          }
          const u: number = Math.min(
            1,
            Math.max(
              0,
              (at - step.window.start) / (step.window.end - step.window.start),
            ),
          );
          const phase: number =
            AutoMovieEngineMotionSampling.minimumJerkShare(u);
          const rotation: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.fromAxisAngle(UP, posture.yaw);
          const shift: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(rotation, {
              x: step.offset.x * phase,
              y: step.clearance * Math.sin(Math.PI * u),
              z: step.offset.z * phase,
            });
          const moved: IAutoMovieHumanLimbGoal = shifted(canted, shift);
          limbs[id] = sheds(
            context.body,
            posture,
            side,
            moved,
            at <= step.window.start
              ? humanFootRelaxLoad(at, step.window.start)
              : at >= step.window.end
                ? humanFootRelaxLoad(at, Infinity, step.window.end)
                : 0,
          );
          // The toes extend by the heel's rise, so they stay on the ice
          // ahead of the toes' joint instead of dipping into it.
          if (moved.rotation !== undefined && limbs[id]!.rotation !== undefined)
            joints[`${side}Toes`] = [
              Math.max(
                0,
                humanFootPitch(moved.rotation) -
                  humanFootPitch(limbs[id]!.rotation!),
              ),
              0,
              0,
            ];
        }
        return { ...posture, limbs, joints };
      },
    };
  }

  /*
   * Bring a flat-foot curler into a low delivery on a straight glide.
   * Parameter context: The lead side, trailing shoe and pelvis drop.
   * Returns: The straight glide with a distinct forefoot and loaded sole.
   */
  export function curl(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ICurlDeliveryParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, params }: typeof context = context;
    const base: IAutoMovieMotionHumanActionPlan =
      HumanSurfaceGlide.plan(context);
    const leg: number = body.measure.thigh + body.measure.shank;
    AutoMovieMotionHumanRefusal.Bound.within("drop", params.drop, 0, leg, "m", "minimum");
    AutoMovieMotionHumanRefusal.Bound.within("trail", params.trail, 0, leg, "m", "minimum");
    // The toes extend by the heel's rise to stay on the ice, so the rise is
    // bounded by the toes' own extension.
    AutoMovieMotionHumanRefusal.Bound.within(
      "heel",
      params.heel,
      0,
      humanRangeLimit(
        params.lead === "left" ? "rightToes" : "leftToes",
        "flexion",
      ) ?? 90,
      "deg",
      "minimum",
    );
    const side: AutoMovieHumanSide = params.lead === "left" ? "right" : "left";
    const ball: IAutoMovieVector3 = humanFootOffset(body, side, "ball");
    const trailing: AutoMovieHumanLimb = `${side}Leg`;
    const leading: AutoMovieHumanLimb = `${params.lead}Leg`;
    return {
      ...base,
      events: [...base.events, { name: "delivery", share: CURL_DELIVERY }].sort(
        (left: IAutoMovieMotionEvent, right: IAutoMovieMotionEvent): number =>
          left.share - right.share,
      ),
      posture: (at: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = base.posture(at);
        const share: number = at / base.duration;
        const set: number =
          AutoMovieEngineMotionSampling.minimumJerkShare(share / CURL_SET) *
          (params.stop === true
            ? 1 -
              AutoMovieEngineMotionSampling.minimumJerkShare(
                (share - 1 + HumanSurfaceGlide.BRAKE) / HumanSurfaceGlide.BRAKE,
              )
            : 1);
        const facing: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.fromAxisAngle(UP, posture.yaw);
        const back: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          facing,
          {
            x: 0,
            y: 0,
            z: -params.trail * set,
          },
        );
        const goal: IAutoMovieHumanLimbGoal = posture.limbs[trailing]!;
        return {
          ...posture,
          root: { ...posture.root, y: posture.root.y - params.drop * set },
          // The trailing shoe's heel rises about its ball; its toes extend
          // by as much, so they lie on the ice ahead of the ball instead of
          // dipping into it.
          joints: {
            ...posture.joints,
            [`${side}Toes`]: [params.heel * set, 0, 0],
          },
          limbs: {
            ...posture.limbs,
            [leading]: shifted(
              posture.limbs[leading]!,
              AutoMovieEngineVector3.scale(back, -1),
            ),
            [trailing]: shifted(
              pivotSurfaceFoot(goal, ball, CROSS, params.heel * set),
              back,
            ),
          },
        };
      },
    };
  }
}

/*
 * Left and right legs fitted against the moving ice plane.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
/*
 * Canonical axes before the foot or carrier rotation.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const CROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * Share of a curling delivery spent lowering into the slide (provisional
 * staging; the cited study gives the stance, not its timing).
 */
const CURL_SET: number = 0.3;

/*
 * Share of a curling delivery at which its `delivery` event is named, mid-slide
 * (provisional staging).
 */
const CURL_DELIVERY: number = 0.5;
/*
 * A stepping blade within the dorsal range of the weight it bears
 * (`motionHumanFootRelax`): as it sheds the body before it leaves, its
 * heel rises about the toes' joint, which stays on the ice, so it leaves within
 * the unloaded ankle's range and flies so; it lowers again as it takes the body
 * back.
 */
function sheds(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  goal: IAutoMovieHumanLimbGoal,
  share: number,
): IAutoMovieHumanLimbGoal {
  if (goal.rotation === undefined) return goal;
  const placed: IAutoMovieMotionHumanFoot.IPlacement = motionHumanFootRelax(
    body,
    posture,
    side,
    { ankle: goal.point, rotation: goal.rotation },
    share,
  );
  return {
    ...shifted(goal, AutoMovieEngineVector3.subtract(placed.ankle, goal.point)),
    rotation: placed.rotation,
  };
}
/*
 * Translate both the ankle target and its knee bend hint with a released foot.
 */
function shifted(
  goal: IAutoMovieHumanLimbGoal,
  by: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: AutoMovieEngineVector3.add(goal.point, by),
    bend: AutoMovieEngineVector3.add(goal.bend, by),
  };
}
