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
   * @returns Whether the response fell.
   */
  export function push(scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse): boolean {
    const jump: IAutoMovieVector3 = scope.pushes.shift()!.velocity;
    scope.state = {
      xi: {
        x: scope.state.xi.x + jump.x / scope.omega,
        z: scope.state.xi.z + jump.z / scope.omega,
      },
      c: scope.state.c,
    };
    scope.branches.push({ kind: "push", seconds: scope.t });
    if (scope.mode !== "single") {
      AutoMovieEnginePhysicalDisturbanceResponse.test(scope);
      return false;
    }
    const s: AutoMovieEnginePhysicalDisturbanceResponse.IStep = scope.step!;
    scope.recovery = AutoMovieEnginePhysicalPushRecovery.singleSupport({
      state: scope.recovery,
      capture: AutoMovieEnginePhysicalDisturbanceForm.toLocal(scope.state.xi),
      desired: AutoMovieEnginePhysicalDisturbanceForm.toLocal(
        AutoMovieEnginePhysicalDisturbanceForm.evaluate(scope.reference, scope.t, scope.omega).position,
      ),
    });
    const from: AutoMovieEnginePhysicalIcpPlannerTools.IState = AutoMovieEnginePhysicalDisturbanceFollow.swingAt(
      scope.swings,
      s.swing.bone,
      scope.t,
    );
    const moved = AutoMovieEnginePhysicalDisturbancePlacement.place(
      scope,
      s.stance,
      s.swing,
      from.position,
      s.touchdown - scope.t,
    );
    if (!moved.viable) {
      scope.branches.push({
        kind: "fall",
        seconds: scope.t,
        bone: s.swing.bone,
      });
      scope.fallen = scope.t;
      return true;
    }
    if (!moved.adjusted) return false;
    s.target = moved.target;
    s.viable = moved.viable;
    s.plan = AutoMovieEnginePhysicalDisturbancePlacement.plan(
      scope,
      s.support,
      s.swing,
      s.target,
      s.touchdown - scope.t,
    );
    scope.reference = AutoMovieEnginePhysicalDisturbanceForm.segmented(scope.t, s.plan);
    scope.swings.push({
      bone: s.swing.bone,
      start: scope.t,
      end: s.touchdown,
      from,
      to: s.target,
    });
    scope.footstep = {
      bone: s.swing.bone,
      position: s.target,
      viable: s.viable,
    };
    return false;
  }

  /**
   * The trigger: the step out of a fall.
   *
   * @param scope The response, at the trigger.
   * @returns Whether the response fell.
   */
  export function trigger(scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse): boolean {
    const swing: Foot = scope.placed.find(
      (foot: Foot): boolean => foot.bone === scope.trigger!.swing,
    )!;
    const stance: Foot[] = AutoMovieEnginePhysicalDisturbanceResponse.planted(scope).filter(
      (foot: Foot): boolean => foot.bone !== swing.bone,
    );
    const support: Foot = AutoMovieEnginePhysicalDisturbanceResponse.merge(stance, swing);
    scope.recovery = AutoMovieEnginePhysicalPushRecovery.fall(scope.recovery);
    const placedAt = AutoMovieEnginePhysicalDisturbancePlacement.place(
      scope,
      stance,
      swing,
      swing.frame.origin,
      AutoMovieEnginePhysicalDisturbanceForm.ZULU.swingTime,
    );

    // No capturable step: the response ends in a fall, which the physics
    // takes from here with the fall's contacts.
    if (!placedAt.viable) {
      scope.branches.push({ kind: "fall", seconds: scope.t, bone: swing.bone });
      scope.fallen = scope.t;
      return true;
    }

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
    const region: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalDisturbancePlacement.reachable(
      scope,
      stance,
      swing,
      duration,
    );
    const trial: AutoMovieEnginePhysicalDisturbanceForm.IState =
      AutoMovieEnginePhysicalDisturbanceFollow.follow([], {
        phase: "single",
        reference: AutoMovieEnginePhysicalDisturbanceForm.segmented(
          scope.t,
          AutoMovieEnginePhysicalDisturbancePlacement.plan(scope, support, swing, placedAt.target, duration),
        ),
        support: AutoMovieEnginePhysicalDisturbanceResponse.supportOf(stance),
        start: scope.t,
        end: scope.t + duration,
        xi: scope.state.xi,
        c: scope.state.c,
        omega: scope.omega,
      });
    // The sole's outline is placed to contain xi(T), as the footstep
    // adjustor places the foot's outline rather than its point
    // (`AutoMovieEnginePhysicalFootstepAdjustor`): the endpoints whose sole holds xi(T)
    // are xi(T) less the sole's outline about its endpoint, and the
    // footstep is the one of them in the region nearest the sole centred
    // on xi(T); with none in the region, xi(T)'s projection into it.
    const facing: AutoMovieEnginePhysicalPlanarPolygon.IFrame = {
      origin: { x: 0, z: 0 },
      forward: swing.frame.forward,
    };
    const holding: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
      swing.polygon.map(
        (v: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
          AutoMovieEnginePhysicalDisturbanceForm.toLocal(AutoMovieEnginePhysicalDisturbanceForm.add(trial.xi, AutoMovieEnginePhysicalPlanarPolygon.world(facing, v), -1)),
      ),
    );
    const centred: AutoMovieEnginePhysicalPlanarPolygon.IPoint = AutoMovieEnginePhysicalDisturbanceForm.toLocal(
      AutoMovieEnginePhysicalDisturbanceForm.add(
        trial.xi,
        AutoMovieEnginePhysicalPlanarPolygon.world(facing, AutoMovieEnginePhysicalPlanarPolygon.centroid(AutoMovieEnginePhysicalPlanarPolygon.hull(swing.polygon))),
        -1,
      ),
    );
    const both: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
      region.length >= 3 ? AutoMovieEnginePhysicalPlanarPolygon.intersect(region, holding) : [];
    const under: AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      both.length >= 3
        ? AutoMovieEnginePhysicalDisturbanceForm.toWorld(AutoMovieEnginePhysicalPlanarPolygon.project(both, centred))
        : region.length >= 3
          ? AutoMovieEnginePhysicalDisturbanceForm.toWorld(AutoMovieEnginePhysicalPlanarPolygon.project(region, AutoMovieEnginePhysicalDisturbanceForm.toLocal(trial.xi)))
          : placedAt.target;
    placedAt.target = under;
    const step: AutoMovieEnginePhysicalDisturbanceResponse.IStep = {
      support,
      stance,
      swing,
      target: under,
      touchdown: scope.t + duration,
      plan: AutoMovieEnginePhysicalDisturbancePlacement.plan(scope, support, swing, under, duration),
      viable: placedAt.viable,
    };
    scope.step = step;
    scope.footstep = {
      bone: swing.bone,
      position: placedAt.target,
      viable: placedAt.viable,
    };
    scope.swings.push({
      bone: swing.bone,
      start: scope.t,
      end: step.touchdown,
      from: { position: swing.frame.origin, velocity: { x: 0, z: 0 } },
      to: placedAt.target,
    });
    scope.contacts.push({
      start: scope.t,
      bones: stance.map((foot: Foot): string => foot.bone),
    });
    scope.branches.push({
      kind: "trigger",
      seconds: scope.t,
      bone: swing.bone,
    });
    scope.reference = AutoMovieEnginePhysicalDisturbanceForm.segmented(scope.t, step.plan);
    scope.mode = "single";
    scope.trigger = undefined;
    scope.outside = undefined;
    scope.hold = undefined;
    scope.standingEnd = undefined;
    return false;
  }

  /**
   * The touchdown: the transfer to standing.
   *
   * @param scope The response, at the touchdown.
   */
  export function touchdown(scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse): void {
    const s: AutoMovieEnginePhysicalDisturbanceResponse.IStep = scope.step!;
    const landing: Foot = {
      ...s.swing,
      frame: { origin: s.target, forward: s.swing.frame.forward },
    };
    scope.placed[
      scope.placed.findIndex((foot: Foot): boolean => foot.bone === landing.bone)
    ] = landing;
    scope.contacts.push({
      start: scope.t,
      bones: [...s.stance.map((foot: Foot): string => foot.bone), landing.bone],
    });
    scope.branches.push({
      kind: "touchdown",
      seconds: scope.t,
      bone: landing.bone,
    });
    const last: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.evaluate(
      scope.reference,
      scope.t,
      scope.omega,
    ).position;
    const left: Foot = s.support.side === "left" ? s.support : landing;
    const right: Foot = s.support.side === "left" ? landing : s.support;
    scope.pair = { left, right };
    scope.reference = AutoMovieEnginePhysicalDisturbanceForm.transfer(
      scope.t,
      AutoMovieEnginePhysicalIcpPlanner.toStanding({
        feet: { left, right },
        support: s.support.side,
        desired: last,
        center: scope.state.c,
      }),
      AutoMovieEnginePhysicalDisturbanceResponse.soles(scope),
    );
    scope.hold = {
      reference: scope.reference,
      done: scope.t + AutoMovieEnginePhysicalIcpPlanner.DEFAULTS.finalTransfer,
      checked: false,
    };
    scope.mode = "toStanding";
    scope.step = undefined;
    scope.recovery = AutoMovieEnginePhysicalPushRecovery.reset(scope.recovery);
    AutoMovieEnginePhysicalDisturbanceResponse.test(scope);
  }

  /**
   * The transfer to standing's exit test, then its exit.
   *
   * @param scope The response, at the transfer's end.
   */
  export function exit(scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse): void {
    const hold: NonNullable<AutoMovieEnginePhysicalDisturbanceResponse.IResponse["hold"]> = scope.hold!;
    const point: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = AutoMovieEnginePhysicalDisturbanceForm.evaluate(
      hold.reference,
      scope.t,
      scope.omega,
    ).position;
    const error: number = Math.hypot(
      scope.state.xi.x - point.x,
      scope.state.xi.z - point.z,
    );
    if (!hold.checked && error >= scope.tolerance) {
      hold.checked = true;
      hold.done =
        scope.t +
        Math.log(error / scope.tolerance) / (scope.omega * scope.across);
      return;
    }
    scope.reference = AutoMovieEnginePhysicalDisturbanceForm.transfer(
      scope.t,
      AutoMovieEnginePhysicalIcpPlanner.standing({
        soles: AutoMovieEnginePhysicalDisturbanceResponse.soles(scope),
        from: { position: point, velocity: { x: 0, z: 0 } },
        to: AutoMovieEnginePhysicalDisturbanceResponse.target(scope),
      }),
      AutoMovieEnginePhysicalDisturbanceResponse.soles(scope),
    );
    scope.branches.push({ kind: "standing", seconds: scope.t });
    scope.standingEnd =
      scope.t + AutoMovieEnginePhysicalIcpPlanner.DEFAULTS.finalTransfer;
    scope.mode = "standing";
    scope.recovery = AutoMovieEnginePhysicalPushRecovery.reset(scope.recovery);
    scope.hold = undefined;
    AutoMovieEnginePhysicalDisturbanceResponse.test(scope);
  }

  /**
   * The standing cubic's end: its target at rest.
   *
   * @param scope The response, at the standing cubic's end.
   */
  export function end(scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse): void {
    scope.branches.push({ kind: "end", seconds: scope.t });
    scope.reference = AutoMovieEnginePhysicalDisturbanceForm.constant(scope.t, AutoMovieEnginePhysicalDisturbanceResponse.target(scope).position);
    scope.mode = "after";
    scope.standingEnd = undefined;
    AutoMovieEnginePhysicalDisturbanceResponse.test(scope);
  }
}

/*
 * The closed forms the branch points lay.
 */

/*
 * A planted foot.
 */
type Foot = AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;
