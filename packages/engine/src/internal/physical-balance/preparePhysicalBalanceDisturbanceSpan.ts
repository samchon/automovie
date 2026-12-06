import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { createPhysicalDisturbanceResponse } from "../physical-disturbance/createPhysicalDisturbanceResponse";
import { endPhysicalDisturbanceBranches } from "../physical-disturbance/endPhysicalDisturbanceBranches";
import { exitPhysicalDisturbanceBranches } from "../physical-disturbance/exitPhysicalDisturbanceBranches";
import { preparePhysicalDisturbanceFollowPiece } from "../physical-disturbance/preparePhysicalDisturbanceFollowPiece";
import { preparePhysicalDisturbanceFollowSpan } from "../physical-disturbance/preparePhysicalDisturbanceFollowSpan";
import { preparePhysicalDisturbanceFollowSwingAt } from "../physical-disturbance/preparePhysicalDisturbanceFollowSwingAt";
import { pushPhysicalDisturbanceBranches } from "../physical-disturbance/pushPhysicalDisturbanceBranches";
import { testPhysicalDisturbanceResponse } from "../physical-disturbance/testPhysicalDisturbanceResponse";
import { touchdownPhysicalDisturbanceBranches } from "../physical-disturbance/touchdownPhysicalDisturbanceBranches";
import { triggerPhysicalDisturbanceBranches } from "../physical-disturbance/triggerPhysicalDisturbanceBranches";

export function preparePhysicalBalanceDisturbanceSpan(
  input: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanInput,
): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult {
  /*
   * A biped's response to a stated disturbance, prepared once for the span: IHMC
   * 201903's push recovery and capture-point plans laid from the state just after
   * the first push, every moving span a closed-form curve between the few branch
   * points where the response changes, and `sample(t)` a pure evaluation at any
   * time in any order.
   *
   * Branch points, and what each does as the reference's states do:
   *
   * - A push: the centre of mass's velocity jumps by the push's impulse over the
   *   mass, the capture point by that over omega. In double support the push
   *   recovery's fall test runs (`AutoMovieEnginePhysicalPushRecovery.doubleSupport`), and a
   *   fall triggers a step the policy's reaction time after the capture point
   *   left the support; in single support the footstep is checked again against
   *   the capture region with the swing time left and, when it moves, the plan is
   *   made again from then (`WalkingSingleSupportState` l.136-163) and the swing
   *   foot's cubic re-aimed from where it is.
   * - The trigger: the footstep in the support foot's one-step capture region
   *   (`AutoMovieEnginePhysicalPushRecovery.checkAndUpdate`) and the single-support plan to it
   *   (`AutoMovieEnginePhysicalIcpPlanner.singleSupport`).
   * - The touchdown, the swing time after the trigger (`ZULU.swingTime`): the
   *   transfer to standing (`AutoMovieEnginePhysicalIcpPlanner.toStanding`), done once its
   *   duration has run and the capture point is within `maxErrorToStanding` of
   *   its hold (`TransferToStandingState.isDone`), found in closed form from the
   *   error's decay.
   * - A fall: no capturable footstep, the one-step capture region empty at the
   *   trigger or after a push in single support, ends the response there; the
   *   body is handed back to the physics, which takes the fall's contacts.
   * - Standing: the cubic to the authored capture point
   *   (`AutoMovieEnginePhysicalIcpPlanner.standing`), and at its end the authored capture point
   *   at rest.
   *
   * Between them each plan's capture point xi_d is a chain of closed forms read
   * off the built plan on fixed soles: an exponential from a constant pivot, q +
   * r e^(omega t), or a cubic, a0 + a1 t + a2 t^2 + a3 t^3. The ICP controller
   * acts on the error e = xi - xi_d (`AutoMovieEnginePhysicalIcpController`, Zulu's gains):
   *
   * - Its proportional law, the pivot xi_d - xi_d' / omega + (1 + K_p) e, gives
   *   e(t) = e0 e^(-omega K_p t) along and across the plan's motion, split at
   *   each piece's start, a plan at rest taking the across gain both ways.
   * - Its centre-of-pressure constraint: while that pivot lies outside the support,
   *   the program holds it on the support, the projection of the unconstrained
   *   one taken as the piece starts, and xi(t) = cmp + (xi0 - cmp) e^(omega t)
   *   (`CapturePointTools.computeDesiredCapturePointPosition`) until the
   *   unconstrained pivot comes back inside, found in closed form where xi_d has
   *   a constant pivot, its path then a line; over a cubic it is held to the
   *   cubic's end.
   *
   * The centre of mass follows c' = omega (xi - c) in closed form on each piece:
   * a constant pivot's response (`CoMIntegrationTools
   * .integrateCoMPositionWithConstantCMP`), a cubic's
   * (`integrateCoMPositionOverPolynomial`), and an error term b e^(-lambda t)'s,
   * b omega / (omega - lambda) e^(-lambda t), with the homogeneous e^(-omega t)
   * term carrying the piece's initial value. The ground's reaction is the
   * pendulum's: m omega^2 (c - cmp) across the floor and the weight up, at the
   * pivot, shared between two planted feet by the pivot's place along the line
   * between them.
   *
   * A swing foot follows the planner's velocity-constrained cubic to its footstep
   * at rest (`AutoMovieEnginePhysicalIcpPlannerTools.cubic`), on the floor as the recovery
   * step's clearance is zero.
   *
   * Points are world floor points (x, z), metres; times local seconds.
   * @param input The state just after the first push and the pushes after it.
   * @returns The prepared span.
   * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CapturePointTools.java
   * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CoMIntegrationTools.java
   * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CapturePointTools.java
   * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CoMIntegrationTools.java
   */
  let scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse =
    testPhysicalDisturbanceResponse(
      createPhysicalDisturbanceResponse(input),
    );
  const { omega, t0, tolerance, across } = scope;
  for (let guard: number = 0; guard < 256; ++guard) {
    const push: number = scope.pushes[0]?.seconds ?? Number.POSITIVE_INFINITY;
    const event: number =
      scope.mode === "single"
        ? scope.step!.touchdown
        : scope.trigger !== undefined
          ? scope.trigger.time
          : scope.hold !== undefined
            ? scope.hold.done
            : (scope.standingEnd ?? Number.POSITIVE_INFINITY);
    const next: number = Math.min(push, event);
    const followed: AutoMovieEnginePhysicalDisturbanceFollow.IFollowResult =
      scope.motion.follow({
        phase: scope.mode,
        start: scope.t,
        end: next,
        xi: scope.state.xi,
        c: scope.state.c,
      });
    scope = {
      ...scope,
      pieces: [...scope.pieces, ...followed.pieces],
      state: followed.state,
    };
    if (next === Infinity) break;
    scope = { ...scope, t: next };

    // A push, the trigger, the touchdown, the transfer to standing's exit
    // and the standing cubic's end, in that order at one instant.
    if (push <= event)
      scope = pushPhysicalDisturbanceBranches(scope);
    else if (
      scope.mode !== "single" &&
      scope.trigger !== undefined &&
      scope.t >= scope.trigger.time
    )
      scope = triggerPhysicalDisturbanceBranches(scope);
    else if (scope.mode === "single")
      scope = touchdownPhysicalDisturbanceBranches(scope);
    else if (scope.hold !== undefined)
      scope = exitPhysicalDisturbanceBranches(scope);
    else scope = endPhysicalDisturbanceBranches(scope);
    if (scope.fallen !== undefined) break;
  }
  const { t, mode, state, footstep, fallen, swings, contacts } = scope;

  // The response's settling: the last piece's error within the tolerance of
  // its plan, from its decay.
  // A response that falls at its first push has no moving span: it holds
  // the state just after the push.
  const pieces: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece[] =
    scope.pieces.length > 0
      ? scope.pieces
      : [
          preparePhysicalDisturbanceFollowPiece(
            {
              start: t0,
              end: Number.POSITIVE_INFINITY,
              phase: mode,
              saturated: false,
              form: { kind: "exp", start: t0, q: state.xi, r: { x: 0, z: 0 } },
              errors: [],
              c0: state.c,
            },
            omega,
          ),
        ];
  const last: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece = pieces[pieces.length - 1]!;
  const residual: number = last.errors.reduce(
    (sum: number, error): number => sum + Math.hypot(error.b.x, error.b.z),
    0,
  );
  const settled: number =
    fallen ??
    Math.max(
      t,
      residual > tolerance
        ? last.start + Math.log(residual / tolerance) / (omega * across)
        : last.start,
    );
  const branches: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[] =
    fallen === undefined &&
    !scope.branches.some((branch): boolean => branch.kind === "end")
      ? [...scope.branches, { kind: "end", time: settled }]
      : scope.branches;
  return preparePhysicalDisturbanceFollowSpan({
    pieces,
    branches,
    footstep,
    input,
    end: settled,
    feet: input.feet.map(
      (
        foot: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
        place: number,
      ): ((t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor) => {
        const { origin } = foot.frame;
        // The foot leaves its stand after its first swing starts.
        const leaving: number =
          swings.find((swing: AutoMovieEnginePhysicalDisturbanceFollow.ISwing): boolean => swing.limb === place)
            ?.start ?? Number.POSITIVE_INFINITY;
        const swingAt: ReturnType<
          typeof AutoMovieEnginePhysicalDisturbanceFollow.prepareSwingAt
        > = preparePhysicalDisturbanceFollowSwingAt(
          swings,
          place,
          foot.bone,
        );
        return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
          leaving < t ? swingAt(t).position : origin;
      },
    ),
    contacts,
  });
}
