import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalDisturbanceFollow } from "./AutoMovieEnginePhysicalDisturbanceFollow";
import { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import {
  AutoMovieEnginePhysicalDisturbancePlacement,
} from "./AutoMovieEnginePhysicalDisturbancePlacement";
import {
  AutoMovieEnginePhysicalDisturbanceResponse,
} from "./AutoMovieEnginePhysicalDisturbanceResponse";
import { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import type {
  AutoMovieEnginePhysicalIcpPlannerTools,
} from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import {
  AutoMovieEnginePhysicalPushRecovery,
} from "./AutoMovieEnginePhysicalPushRecovery";

/**
 * The branch points of a disturbance response being laid
 * (`preparePhysicalDisturbanceSpan`): each moves the response on from the
 * instant it is reached.
 */
export namespace AutoMovieEnginePhysicalDisturbanceBranches {
  /**
   * A push: the velocity's jump, then the state's own test; in single support,
   * the footstep checked again and, when it moves, the plan made again.
   *
   * @param scope The response, at the push.
   * @returns The response after the push, fallen when it fell there.
   */
  export function push(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    const { t, omega } = scope;
    const jump: IAutoMovieVector3 = scope.pushes[0]!.velocity;
    const pushed: AutoMovieEnginePhysicalDisturbanceResponse.IResponse = {
      ...scope,
      pushes: scope.pushes.slice(1),
      state: {
        xi: {
          x: scope.state.xi.x + jump.x / omega,
          z: scope.state.xi.z + jump.z / omega,
        },
        c: scope.state.c,
      },
      branches: [...scope.branches, { kind: "push", time: t }],
    };
    if (pushed.mode !== "single")
      return AutoMovieEnginePhysicalDisturbanceResponse.test(pushed);
    const s: AutoMovieEnginePhysicalDisturbanceResponse.IStep = pushed.step!;
    const checked: AutoMovieEnginePhysicalDisturbanceResponse.IResponse = {
      ...pushed,
      recovery: AutoMovieEnginePhysicalPushRecovery.singleSupport({
        state: pushed.recovery,
        capture: AutoMovieEnginePhysicalDisturbanceForm.toLocal(pushed.state.xi),
        desired: AutoMovieEnginePhysicalDisturbanceForm.toLocal(
          AutoMovieEnginePhysicalDisturbanceForm.prepareEvaluate(pushed.reference, omega)(t).position,
        ),
      }),
    };
    const from: AutoMovieEnginePhysicalIcpPlannerTools.IState = AutoMovieEnginePhysicalDisturbanceFollow.prepareSwingAt(
      checked.swings,
      s.limb,
      s.swing.bone,
    )(t);
    const moved: AutoMovieEnginePhysicalDisturbancePlacement.IPlaceResult =
      AutoMovieEnginePhysicalDisturbancePlacement.preparePlace(
        checked,
        s.stance,
        s.swing,
      )(from.position, s.touchdown - t);
    const { recovery } = moved;
    if (!moved.viable)
      return {
        ...checked,
        recovery,
        branches: [
          ...checked.branches,
          { kind: "fall", time: t, bone: s.swing.bone },
        ],
        fallen: t,
      };
    if (!moved.adjusted) return { ...checked, recovery };
    const step: AutoMovieEnginePhysicalDisturbanceResponse.IStep = {
      ...s,
      target: moved.target,
      viable: moved.viable,
      plan: AutoMovieEnginePhysicalDisturbancePlacement.preparePlan(
        checked,
        s.support,
        s.swing,
      )(moved.target, s.touchdown - t),
    };
    return {
      ...checked,
      recovery,
      step,
      reference: AutoMovieEnginePhysicalDisturbanceForm.segmented(t, step.plan),
      swings: [
        ...checked.swings,
        {
          limb: s.limb,
          start: t,
          end: s.touchdown,
          from,
          to: step.target,
        },
      ],
      footstep: {
        bone: s.swing.bone,
        position: step.target,
        viable: step.viable,
      },
    };
  }

  /**
   * The trigger: the step out of a fall.
   *
   * @param scope The response, at the trigger.
   * @returns The response after the trigger, fallen when it fell there.
   */
  export function trigger(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    const { t } = scope;
    const limb: number = scope.trigger!.swing;
    const swing: Foot = scope.placed[limb]!;
    const planted: number[] = scope.contacts[
      scope.contacts.length - 1
    ]!.feet.filter((place: number): boolean => place !== limb);
    const stance: Foot[] = planted.map(
      (place: number): Foot => scope.placed[place]!,
    );
    const support: Foot = AutoMovieEnginePhysicalDisturbanceResponse.merge(stance, swing);
    const falling: AutoMovieEnginePhysicalDisturbanceResponse.IResponse = {
      ...scope,
      recovery: AutoMovieEnginePhysicalPushRecovery.fall(scope.recovery),
    };
    const placedAt: AutoMovieEnginePhysicalDisturbancePlacement.IPlaceResult =
      AutoMovieEnginePhysicalDisturbancePlacement.preparePlace(
        falling,
        stance,
        swing,
      )(
        swing.frame.origin,
        AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime,
      );
    const { recovery } = placedAt;

    // No capturable step: the response ends in a fall, which the physics
    // takes from here with the fall's contacts.
    if (!placedAt.viable)
      return {
        ...falling,
        recovery,
        branches: [
          ...falling.branches,
          { kind: "fall", time: t, bone: swing.bone },
        ],
        fallen: t,
      };

    // The swing sped up to the time the capture region prefers, no shorter
    // than a recovery's minimum (`WalkingSingleSupportState
    // .requestSwingSpeedUpIfNeeded` l.364-381, `hasMinimumTimePassed`
    // l.405-414).
    const duration: number =
      placedAt.preferred > 0
        ? Math.max(
            AutoMovieEnginePhysicalDisturbanceForm.ZULU.minimumSwingTime,
            Math.min(AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime, placedAt.preferred),
          )
        : AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime;
    // The footstep under the response's own capture point at touchdown:
    // the single-support response laid once toward the projected footstep
    // gives the capture point at its end, xi(T), and the footstep is that
    // point projected into the region, the swing foot's place the
    // capture point reaches, as the reference checks the footstep against
    // the capture point through the swing (`WalkingSingleSupportState`
    // l.136-163); the plan is laid again toward it.
    const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalDisturbancePlacement.prepareReachable(
      scope,
      stance,
      swing,
    )(duration);
    const plan: (
      target: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
      duration: number,
    ) => AutoMovieEnginePhysicalIcpPlanner.ISinglePlan =
      AutoMovieEnginePhysicalDisturbancePlacement.preparePlan(
        scope,
        support,
        swing,
      );
    const trial: AutoMovieEnginePhysicalDisturbanceForm.IState =
      AutoMovieEnginePhysicalDisturbanceFollow.follow({
        phase: "single",
        reference: AutoMovieEnginePhysicalDisturbanceForm.segmented(
          t,
          plan(placedAt.target, duration),
        ),
        support: AutoMovieEnginePhysicalDisturbanceResponse.supportOf(stance),
        start: t,
        end: t + duration,
        xi: scope.state.xi,
        c: scope.state.c,
        omega: scope.omega,
      }).state;
    // The sole's outline is placed to contain xi(T), as the footstep
    // adjustor places the foot's outline rather than its point
    // (`AutoMovieEnginePhysicalFootstepAdjustor`): the endpoints whose sole holds xi(T)
    // are xi(T) less the sole's outline about its endpoint, and the
    // footstep is the one of them in the region nearest the sole centred
    // on xi(T); with none in the region, xi(T)'s projection into it.
    const facing: (
      point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      AutoMovieEnginePhysicalPlanarPolygon.prepareWorld({
        origin: { x: 0, z: 0 },
        forward: swing.frame.forward,
      });
    const holding: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
      swing.polygon.map(
        (v: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
          AutoMovieEnginePhysicalDisturbanceForm.toLocal(AutoMovieEnginePhysicalDisturbanceForm.add(trial.xi, facing(v), -1)),
      ),
    );
    const centred: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(
      AutoMovieEnginePhysicalDisturbanceForm.add(
        trial.xi,
        facing(AutoMovieEnginePhysicalPlanarPolygon.centroid(AutoMovieEnginePhysicalPlanarPolygon.hull(swing.polygon))),
        -1,
      ),
    );
    const both: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
      region.length >= 3 ? AutoMovieEnginePhysicalPlanarPolygon.intersect(region, holding) : [];
    const under: AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      both.length >= 3
        ? AutoMovieEnginePhysicalDisturbanceForm.toWorld(AutoMovieEnginePhysicalPlanarPolygon.prepareProject(both)(centred))
        : region.length >= 3
          ? AutoMovieEnginePhysicalDisturbanceForm.toWorld(AutoMovieEnginePhysicalPlanarPolygon.prepareProject(region)(AutoMovieEnginePhysicalDisturbanceForm.toLocal(trial.xi)))
          : placedAt.target;
    const step: AutoMovieEnginePhysicalDisturbanceResponse.IStep = {
      support,
      stance,
      planted,
      swing,
      limb,
      target: under,
      touchdown: t + duration,
      plan: plan(under, duration),
      viable: placedAt.viable,
    };
    return {
      ...falling,
      recovery,
      step,
      footstep: {
        bone: swing.bone,
        position: under,
        viable: placedAt.viable,
      },
      swings: [
        ...falling.swings,
        {
          limb,
          start: t,
          end: step.touchdown,
          from: { position: swing.frame.origin, velocity: { x: 0, z: 0 } },
          to: under,
        },
      ],
      contacts: [...falling.contacts, { start: t, feet: planted }],
      branches: [
        ...falling.branches,
        { kind: "trigger", time: t, bone: swing.bone },
      ],
      reference: AutoMovieEnginePhysicalDisturbanceForm.segmented(t, step.plan),
      mode: "single",
      trigger: undefined,
      outside: undefined,
      hold: undefined,
      standingEnd: undefined,
    };
  }

  /**
   * The touchdown: the transfer to standing.
   *
   * @param scope The response, at the touchdown.
   * @returns The response after the touchdown.
   */
  export function touchdown(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    const { t } = scope;
    const s: AutoMovieEnginePhysicalDisturbanceResponse.IStep = scope.step!;
    const landing: Foot = {
      ...s.swing,
      frame: { origin: s.target, forward: s.swing.frame.forward },
    };
    const last: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.prepareEvaluate(
      scope.reference,
      scope.omega,
    )(t).position;
    const left: Foot = s.support.side === "left" ? s.support : landing;
    const right: Foot = s.support.side === "left" ? landing : s.support;
    const landed: AutoMovieEnginePhysicalDisturbanceResponse.IResponse = {
      ...scope,
      placed: scope.placed.map(
        (foot: Foot, place: number): Foot => (place === s.limb ? landing : foot),
      ),
      contacts: [...scope.contacts, { start: t, feet: [...s.planted, s.limb] }],
      branches: [
        ...scope.branches,
        { kind: "touchdown", time: t, bone: landing.bone },
      ],
      pair: { left, right },
    };
    const reference: AutoMovieEnginePhysicalDisturbanceForm.IReference = AutoMovieEnginePhysicalDisturbanceForm.transfer(
      t,
      AutoMovieEnginePhysicalIcpPlanner.toStanding({
        feet: { left, right },
        support: s.support.side,
        desired: last,
        center: landed.state.c,
      }),
      AutoMovieEnginePhysicalDisturbanceResponse.soles(landed),
    );
    return AutoMovieEnginePhysicalDisturbanceResponse.test({
      ...landed,
      reference,
      hold: {
        reference,
        done: t + AutoMovieEnginePhysicalIcpPlanner.DEFAULTS.finalTransfer,
        checked: false,
      },
      mode: "toStanding",
      step: undefined,
      recovery: AutoMovieEnginePhysicalPushRecovery.reset(landed.recovery),
    });
  }

  /**
   * The transfer to standing's exit test, then its exit.
   *
   * @param scope The response, at the transfer's end.
   * @returns The response after the test or the exit.
   */
  export function exit(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    const { t } = scope;
    const hold: NonNullable<AutoMovieEnginePhysicalDisturbanceResponse.IResponse["hold"]> = scope.hold!;
    const point: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.prepareEvaluate(
      hold.reference,
      scope.omega,
    )(t).position;
    const error: number = Math.hypot(
      scope.state.xi.x - point.x,
      scope.state.xi.z - point.z,
    );
    if (!hold.checked && error >= scope.tolerance)
      return {
        ...scope,
        hold: {
          reference: hold.reference,
          checked: true,
          done:
            t + Math.log(error / scope.tolerance) / (scope.omega * scope.across),
        },
      };
    const soles: AutoMovieEnginePhysicalIcpPlanner.ISoles =
      AutoMovieEnginePhysicalDisturbanceResponse.soles(scope);
    return AutoMovieEnginePhysicalDisturbanceResponse.test({
      ...scope,
      reference: AutoMovieEnginePhysicalDisturbanceForm.transfer(
        t,
        AutoMovieEnginePhysicalIcpPlanner.standing({
          soles,
          from: { position: point, velocity: { x: 0, z: 0 } },
          to: AutoMovieEnginePhysicalDisturbanceResponse.target(scope),
        }),
        soles,
      ),
      branches: [...scope.branches, { kind: "standing", time: t }],
      standingEnd:
        t + AutoMovieEnginePhysicalIcpPlanner.DEFAULTS.finalTransfer,
      mode: "standing",
      recovery: AutoMovieEnginePhysicalPushRecovery.reset(scope.recovery),
      hold: undefined,
    });
  }

  /**
   * The standing cubic's end: its target at rest.
   *
   * @param scope The response, at the standing cubic's end.
   * @returns The response after it.
   */
  export function end(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    const { t } = scope;
    return AutoMovieEnginePhysicalDisturbanceResponse.test({
      ...scope,
      branches: [...scope.branches, { kind: "end", time: t }],
      reference: AutoMovieEnginePhysicalDisturbanceForm.constant(t, AutoMovieEnginePhysicalDisturbanceResponse.target(scope).position),
      mode: "after",
      standingEnd: undefined,
    });
  }
}

/*
 * The closed forms the branch points lay.
 */

/*
 * A planted foot.
 */
type Foot = AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;
