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

import { prepareHumanFootRelax } from "../../compose/internal/prepareHumanFootRelax";
import { prepareHumanFootRelaxLoad } from "../../compose/internal/prepareHumanFootRelaxLoad";
import { prepareHumanRangeLimit } from "../../internal/reach-range/prepareHumanRangeLimit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { HumanSurfaceGlide } from "./HumanSurfaceGlide";
import { preparePivotSurfaceFoot } from "./preparePivotSurfaceFoot";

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
    AutoMovieMotionHumanRefusal.Bound.least(
      "step.window.start",
      step.window.start,
      0,
      "s",
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "step.window.end",
      step.window.end,
      step.window.start,
      params.duration,
      "s",
      "minimum",
    );
    const span: number = measure.thigh + measure.shank;
    AutoMovieMotionHumanRefusal.Bound.within(
      "step.offset.x",
      step.offset.x,
      -span,
      span,
      "m",
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "step.offset.z",
      step.offset.z,
      -span,
      span,
      "m",
    );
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
      ((step?.window.start ?? 0) + grazing) / base.end;
    const acquired: number =
      ((step?.window.end ?? 0) - grazing) / base.end;
    const stopped: boolean = context.params.stop === true;
    const turnUp: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    // A stepping foot's load, 1 before its window opens and after it closes.
    const releasing: ((t: number) => number) | undefined =
      step === undefined
        ? undefined
        : prepareHumanFootRelaxLoad(step.window.start);
    const acquiring: ((t: number) => number) | undefined =
      step === undefined
        ? undefined
        : prepareHumanFootRelaxLoad(Infinity, step.window.end);
    const stepFoot: string | undefined =
      step === undefined ? undefined : `${step.side}Foot`;
    const span: number =
      step === undefined ? 0 : step.window.end - step.window.start;
    const legs: ILeg[] = SIDES.map(
      (side: AutoMovieHumanSide): ILeg => ({
        id: `${side}Leg`,
        toes: `${side}Toes`,
        pivot:
          edge === undefined
            ? undefined
            : preparePivotSurfaceFoot(edge.pivots[side], FORWARD),
        shed:
          step === undefined || side !== step.side
            ? undefined
            : prepareSheds(context.body, side),
      }),
    );
    return {
      ...base,
      events:
        step === undefined
          ? base.events
          : [
              ...base.events,
              { name: "bladeRelease", time: released * base.end },
              { name: "bladeAcquire", time: acquired * base.end },
            ].sort(
              (
                left: IAutoMovieMotionEvent,
                right: IAutoMovieMotionEvent,
              ): number => left.time - right.time,
            ),
      contacts:
        step === undefined
          ? base.contacts
          : base.contacts.flatMap(
              (
                contact: IAutoMovieMotionHumanContactWindow,
              ): IAutoMovieMotionHumanContactWindow[] =>
                contact.part === stepFoot && contact.kind === "bear"
                  ? [
                      { ...contact, end: released },
                      { ...contact, start: acquired },
                    ]
                  : [contact],
            ),
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = base.posture(t);
        const ratio: number = Math.min(1, Math.max(0, t / base.end));
        const cant: number =
          edge === undefined
            ? 0
            : edge.degrees *
              share(ratio / HumanSurfaceGlide.ACQUIRE) *
              (stopped
                ? 1 -
                  share(
                    (ratio - 1 + HumanSurfaceGlide.BRAKE) /
                      HumanSurfaceGlide.BRAKE,
                  )
                : 1);
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...posture.limbs,
        };
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...posture.joints,
        };
        for (const leg of legs) {
          const goal: IAutoMovieHumanLimbGoal = limbs[leg.id]!;
          const canted: IAutoMovieHumanLimbGoal =
            leg.pivot === undefined ? goal : leg.pivot(goal, cant);
          if (step === undefined || leg.shed === undefined) {
            limbs[leg.id] = canted;
            continue;
          }
          const u: number = Math.min(
            1,
            Math.max(0, (t - step.window.start) / span),
          );
          const eased: number = share(u);
          const rotation: IAutoMovieQuaternion = turnUp(posture.yaw);
          const shift: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(rotation, {
              x: step.offset.x * eased,
              y: step.clearance * Math.sin(Math.PI * u),
              z: step.offset.z * eased,
            });
          const moved: IAutoMovieHumanLimbGoal = shifted(canted, shift);
          limbs[leg.id] = leg.shed(
            posture,
            moved,
            t < step.window.start
              ? releasing!(t)
              : t >= step.window.end
                ? acquiring!(t)
                : 0,
          );
          // The toes extend by the heel's rise, so they stay on the ice
          // ahead of the toes' joint instead of dipping into it.
          if (
            moved.rotation !== undefined &&
            limbs[leg.id]!.rotation !== undefined
          )
            joints[leg.toes] = [
              Math.max(
                0,
                humanFootPitch(moved.rotation) -
                  humanFootPitch(limbs[leg.id]!.rotation!),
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
    AutoMovieMotionHumanRefusal.Bound.within(
      "drop",
      params.drop,
      0,
      leg,
      "m",
      "minimum",
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "trail",
      params.trail,
      0,
      leg,
      "m",
      "minimum",
    );
    // The toes extend by the heel's rise to stay on the ice, so the rise is
    // bounded by the toes' own extension.
    AutoMovieMotionHumanRefusal.Bound.within(
      "heel",
      params.heel,
      0,
      prepareHumanRangeLimit(params.lead === "left" ? "rightToes" : "leftToes")(
        "flexion",
      ) ?? 90,
      "deg",
      "minimum",
    );
    const side: AutoMovieHumanSide = params.lead === "left" ? "right" : "left";
    const ball: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "ball",
    )();
    const pivot: (
      goal: IAutoMovieHumanLimbGoal,
      degrees: number,
    ) => IAutoMovieHumanLimbGoal = preparePivotSurfaceFoot(ball, CROSS);
    const leadsLeft: boolean = params.lead === "left";
    const stopped: boolean = params.stop === true;
    const turnUp: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return {
      ...base,
      events: [...base.events, { name: "delivery", time: CURL_DELIVERY * base.end }].sort(
        (left: IAutoMovieMotionEvent, right: IAutoMovieMotionEvent): number =>
          left.time - right.time,
      ),
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = base.posture(t);
        const ratio: number = t / base.end;
        const set: number =
          share(ratio / CURL_SET) *
          (stopped
            ? 1 -
              share(
                (ratio - 1 + HumanSurfaceGlide.BRAKE) / HumanSurfaceGlide.BRAKE,
              )
            : 1);
        const facing: IAutoMovieQuaternion = turnUp(posture.yaw);
        const back: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          facing,
          {
            x: 0,
            y: 0,
            z: -params.trail * set,
          },
        );
        const ahead: IAutoMovieHumanLimbGoal = shifted(
          leadsLeft ? posture.limbs.leftLeg! : posture.limbs.rightLeg!,
          AutoMovieEngineVector3.scale(back, -1),
        );
        const behind: IAutoMovieHumanLimbGoal = shifted(
          pivot(
            leadsLeft ? posture.limbs.rightLeg! : posture.limbs.leftLeg!,
            params.heel * set,
          ),
          back,
        );
        // The trailing shoe's heel rises about its ball; its toes extend
        // by as much, so they lie on the ice ahead of the ball instead of
        // dipping into it.
        const lifted: readonly [number, number, number] = [
          params.heel * set,
          0,
          0,
        ];
        return {
          ...posture,
          root: { ...posture.root, y: posture.root.y - params.drop * set },
          joints: {
            ...posture.joints,
            ...(leadsLeft ? { rightToes: lifted } : { leftToes: lifted }),
          },
          limbs: {
            ...posture.limbs,
            ...(leadsLeft
              ? { leftLeg: ahead, rightLeg: behind }
              : { rightLeg: ahead, leftLeg: behind }),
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
function prepareSheds(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
  weight: number,
) => IAutoMovieHumanLimbGoal {
  const relax: ReturnType<typeof prepareHumanFootRelax> =
    prepareHumanFootRelax(body, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
    weight: number,
  ): IAutoMovieHumanLimbGoal => {
    if (goal.rotation === undefined) return goal;
    const placed: IAutoMovieMotionHumanFoot.IPlacement = relax(
      posture,
      { ankle: goal.point, rotation: goal.rotation },
      weight,
    );
    return {
      ...shifted(
        goal,
        AutoMovieEngineVector3.subtract(placed.ankle, goal.point),
      ),
      rotation: placed.rotation,
    };
  };
}

/*
 * One leg of the ice glide: its limb and toe joint, the pivot of its blade and,
 * on the stepping side, the reader of its shedding.
 */
interface ILeg {
  id: AutoMovieHumanLimb;
  toes: `${AutoMovieHumanSide}Toes`;
  pivot:
    | ((goal: IAutoMovieHumanLimbGoal, degrees: number) => IAutoMovieHumanLimbGoal)
    | undefined;
  shed:
    | ((
        posture: IAutoMovieMotionHumanPosture,
        goal: IAutoMovieHumanLimbGoal,
        weight: number,
      ) => IAutoMovieHumanLimbGoal)
    | undefined;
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
