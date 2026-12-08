import type { AutoMovieEnginePhysicalAngularMomentumIntegrator } from "../../physics/AutoMovieEnginePhysicalAngularMomentumIntegrator";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalIcpController } from "../../physics/AutoMovieEnginePhysicalIcpController";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { prepareAdvanceAngularMomentumIntegrator } from "../angular-momentum-integrator/prepareAdvanceAngularMomentumIntegrator";
import { preparePhysicalBalanceIcpControllerQp } from "../physical-balance/preparePhysicalBalanceIcpControllerQp";
import type { IPhysicalIcpControllerMotionAxesResult } from "./IPhysicalIcpControllerMotionAxesResult";
import { PHYSICAL_ICP_CONTROLLER_IDENTITY } from "./PHYSICAL_ICP_CONTROLLER_IDENTITY";
import { PHYSICAL_ICP_CONTROLLER_ZULU } from "./PHYSICAL_ICP_CONTROLLER_ZULU";
import { fromPhysicalIcpControllerMotion } from "./fromPhysicalIcpControllerMotion";
import { motionPhysicalIcpControllerAxes } from "./motionPhysicalIcpControllerAxes";
import { stationaryPhysicalIcpController } from "./stationaryPhysicalIcpController";
import { toPhysicalIcpControllerMotion } from "./toPhysicalIcpControllerMotion";

export function preparePhysicalIcpControllerUpdate(
  prepared: AutoMovieEnginePhysicalIcpController.IPrepareInput,
): (input: AutoMovieEnginePhysicalIcpController.IInput) => AutoMovieEnginePhysicalIcpController.IResult {
  const p: AutoMovieEnginePhysicalIcpController.IParameters = {
    ...PHYSICAL_ICP_CONTROLLER_ZULU,
    ...prepared.parameters,
  };
  const along: number = p.kpParallel + 1.0;
  const across: number = p.kpOrthogonal + 1.0;

  // The gains' magnitude's inverse at rest and in motion (l.506-519).
  const restScale: number = p.scaleWeightWithGain
    ? 1.0 / Math.sqrt(2.0 * across * across)
    : 1.0;
  const motionScale: number = p.scaleWeightWithGain
    ? 1.0 / Math.hypot(along, across)
    : 1.0;
  const solve: (
    input: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput,
  ) => AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpSolution | null =
    preparePhysicalBalanceIcpControllerQp({
      cmpWeight: p.cmpWeight,
      dynamicsWeight: p.dynamicsWeight,
      directionWeight: p.directionWeight,
      rateWeight: p.rateWeight / (prepared.dt * prepared.dt),
      copCmpRateWeight: p.copCmpRateWeight / (prepared.dt * prepared.dt),
      safeDistance: p.safeCopDistance,
      dt: prepared.dt,
    });
  const integrate: (
    input: AutoMovieEnginePhysicalAngularMomentumIntegrator.IInput,
  ) => AutoMovieEnginePhysicalAngularMomentumIntegrator.IState =
    prepareAdvanceAngularMomentumIntegrator({
      dt: prepared.dt,
      gains: {
        smart: p.smartIntegrator,
        ki: p.ki,
        threshold: p.stuckThreshold,
        leak: p.integralLeak,
        maximum: p.maxIntegral,
      },
    });
  return (input: AutoMovieEnginePhysicalIcpController.IInput): AutoMovieEnginePhysicalIcpController.IResult => {
    const velocity: AutoMovieEnginePhysicalPlanarPolygon.IPoint = input.desiredVelocity;

  // The centre of mass's velocity omega (xi - c) (l.302;
  // CapturePointTools l.378-383).
    const comVelocity: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: (input.capture.x - input.center.x) * input.omega,
      y: (input.capture.y - input.center.y) * input.omega,
    };

  // The perfect pivot x_ICP - x_ICP' / omega0 and centre of pressure with no
  // planned centre of pressure and a zero offset (l.304-308).
    const perfectCop: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: velocity.x * (-1 / input.omega) + input.desired.x,
      y: velocity.y * (-1 / input.omega) + input.desired.y,
    };

  // The dead-banded error (l.315-317, l.339-351).
    const raw: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: input.capture.x - input.desired.x,
      y: input.capture.y - input.desired.y,
    };
    const magnitude: number = Math.hypot(raw.x, raw.y);
    const error: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    magnitude <= p.deadband
      ? { x: 0, y: 0 }
      : {
          x: raw.x * ((magnitude - p.deadband) / magnitude),
          y: raw.y * ((magnitude - p.deadband) / magnitude),
        };

  // Gains, weights and the motion-frame transform (l.319, l.361-366,
  // l.506-519); the unconstrained feedback K e (l.436-445).
    const atRest: boolean = stationaryPhysicalIcpController(velocity);
    const axes: IPhysicalIcpControllerMotionAxesResult | undefined =
    atRest ? undefined : motionPhysicalIcpControllerAxes(velocity);
    const gains: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    fromPhysicalIcpControllerMotion(axes, along, across);
    const weight: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    fromPhysicalIcpControllerMotion(axes, p.forwardWeight, p.lateralWeight);
    const scale: number = atRest ? restScale : motionScale;
    const feedback: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: gains[0][0] * error.x + gains[0][1] * error.y,
      y: gains[1][0] * error.x + gains[1][1] * error.y,
    };

  // The feedback limits unless just initialized or failing (l.385-408).
    const limited: boolean =
    !input.state.ignoreRateLimit && input.state.failures < 5;
    const solution: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpSolution | null =
    solve({
      error,
      feedForwardCop: perfectCop,
      gains,
      copWeight: [
        [weight[0][0] * scale, weight[0][1] * scale],
        [weight[1][0] * scale, weight[1][1] * scale],
      ],
      direction: feedback,
      previous: { cop: input.state.copDelta, cmp: input.state.cmpDelta },
      support: input.support,
      maximum: limited
        ? {
            transform: toPhysicalIcpControllerMotion(axes),
            x: atRest ? p.maxFeedbackOrthogonal : p.maxFeedbackParallel,
            y: p.maxFeedbackOrthogonal,
          }
        : {
            transform: PHYSICAL_ICP_CONTROLLER_IDENTITY,
            x: Infinity,
            y: Infinity,
          },
      rateLimit: limited ? p.maxFeedbackRate : Infinity,
    });

  // The new solution only when solved (l.418-434, l.447-460), and the
  // integrator after the solve.
    const copDelta: AutoMovieEnginePhysicalPlanarPolygon.IPoint = solution
      ? solution.cop
      : { ...input.state.copDelta };
    const cmpDelta: AutoMovieEnginePhysicalPlanarPolygon.IPoint = solution
      ? solution.cmp
      : { ...input.state.cmpDelta };
    const integrator: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState = integrate(
      {
        state: input.state.integrator,
        desiredVelocity: velocity,
        velocity: comVelocity,
        error,
      },
    );

  // The outputs with zero alphas (l.490-504).
    const cop: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: perfectCop.x + copDelta.x,
      y: perfectCop.y + copDelta.y,
    };
  // The caller's guard (LinearMomentumRateControlModule l.569-598): a
  // pendulum at rest, omega zero, has no perfect pivot, `-1 / omega` being
  // unbounded, so the pivot is the capture point itself.
    const cmp: AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    input.omega === 0
      ? { ...input.capture }
      : {
          x: cop.x + cmpDelta.x + integrator.integral.x,
          y: cop.y + cmpDelta.y + integrator.integral.y,
        };
    return {
      state: {
        copDelta,
        cmpDelta,
        integrator,
        ignoreRateLimit: false,
        failures: solution ? input.state.failures : input.state.failures + 1,
      },
      cop,
      cmp,
      converged: solution !== null,
    };
  };
}
