import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { PHYSICAL_ICP_CONTROLLER_ZULU } from "../icp-controller/PHYSICAL_ICP_CONTROLLER_ZULU";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "../icp-planner/PHYSICAL_ICP_PLANNER_DEFAULTS";
import { physicalPushRecoveryInitial } from "../physical-push-recovery/physicalPushRecoveryInitial";
import { physicalPushRecoverySwingTimes } from "../physical-push-recovery/physicalPushRecoverySwingTimes";
import { preparePhysicalPushRecoveryDoubleSupport } from "../physical-push-recovery/preparePhysicalPushRecoveryDoubleSupport";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";
import { constantPhysicalDisturbanceForm } from "./constantPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceResponseSupport } from "./preparePhysicalDisturbanceResponseSupport";

export function createPhysicalDisturbanceResponse(
  input: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanInput,
): AutoMovieCorePhysicalDisturbanceResponse.IResponse {
  const { omega } = input;
  const t0: number = input.seconds;
  const authored: AutoMovieCorePhysicalIcpPlannerTools.IState = {
    position: { ...input.authored.position },
    velocity: { ...input.authored.velocity },
  };
  const reference = constantPhysicalDisturbanceForm(t0, authored.position);
  const support: AutoMovieCorePhysicalDisturbanceResponse.IPreparedSupport = preparePhysicalDisturbanceResponseSupport(
    input.feet,
    omega,
  );
  return {
    input,
    omega,
    t0,
    authored,
    pieces: [],
    branches: [{ kind: "push", time: t0 }],
    pushes: [...(input.pushes ?? [])]
      .filter((push): boolean => push.seconds > t0)
      .sort((a, b): number => a.seconds - b.seconds),
    reaction: Math.max(0, input.reactionSeconds ?? 0),
    tolerance: PHYSICAL_ICP_PLANNER_DEFAULTS.maxErrorToStanding,
    across: PHYSICAL_ICP_CONTROLLER_ZULU.kpOrthogonal,
    swingTimes: physicalPushRecoverySwingTimes(
      PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime,
      PHYSICAL_DISTURBANCE_FORM_ZULU.controlDt,
    ),
    support,
    motion: support.follow(reference),
    doubleSupport: preparePhysicalPushRecoveryDoubleSupport({
      dt: PHYSICAL_DISTURBANCE_FORM_ZULU.controlDt,
      period: PHYSICAL_DISTURBANCE_FORM_ZULU.controlDt,
    }),

    // The feet: where each stands from when, each swing's cubic, and which
    // stand on the floor from when.
    placed: [...input.feet],
    swings: [],
    contacts: [
      {
        start: t0,
        feet: input.feet.map((_, index: number): number => index),
        outlines: support.outlines,
      },
    ],
    pair: undefined,
    state: {
      xi: {
        x: input.center.x + input.velocity.x / omega,
        z: input.center.z + input.velocity.z / omega,
      },
      c: { x: input.center.x, z: input.center.z },
    },
    t: t0,
    mode: "double",
    outside: undefined,
    recovery: physicalPushRecoveryInitial(),
    trigger: undefined,
    step: undefined,
    hold: undefined,
    standingEnd: undefined,
    footstep: undefined,
    fallen: undefined,
  };
}
