import type { AutoMovieCorePhysicalStanceBalance } from "../../physics/dynamics/AutoMovieCorePhysicalStanceBalance";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { PHYSICAL_STANCE_BALANCE_INTEGRAL } from "./PHYSICAL_STANCE_BALANCE_INTEGRAL";
import { PHYSICAL_STANCE_BALANCE_LOAD_SECONDS } from "./PHYSICAL_STANCE_BALANCE_LOAD_SECONDS";
import { PHYSICAL_STANCE_BALANCE_MARGIN } from "./PHYSICAL_STANCE_BALANCE_MARGIN";

export function preparePhysicalStanceBalanceIntegrate(
  dt: number,
): (
  input: AutoMovieCorePhysicalStanceBalance.IIntegrateInput,
) => AutoMovieCorePhysicalStanceBalance.IIntegral {
  const share: number = Math.min(1, dt / PHYSICAL_STANCE_BALANCE_LOAD_SECONDS);
  const gain: number = PHYSICAL_STANCE_BALANCE_INTEGRAL * share;
  return (
    input: AutoMovieCorePhysicalStanceBalance.IIntegrateInput,
  ): AutoMovieCorePhysicalStanceBalance.IIntegral => {
    const { state, result } = input;
    const last: AutoMovieCorePhysicalIcpPlannerTools.IFloor | undefined =
      state.velocity;
    const acceleration: AutoMovieCorePhysicalIcpPlannerTools.IFloor = last
      ? {
          x:
            state.acceleration.x +
            ((result.velocity.x - last.x) / dt - state.acceleration.x) *
              share,
          z:
            state.acceleration.z +
            ((result.velocity.z - last.z) / dt - state.acceleration.z) *
              share,
        }
      : { ...state.acceleration };
    const next: AutoMovieCorePhysicalStanceBalance.IIntegral = {
      ...state,
      bias: input.reset ? { x: 0, z: 0 } : { ...state.bias },
      acceleration,
      velocity: { x: result.velocity.x, z: result.velocity.z },
    };
    if (input.reset || input.frozen) return next;
    const omega2: number = result.omega * result.omega;
    const x: number =
      state.bias.x +
      gain *
        (result.pressure.x -
          (input.real?.x ?? result.center.x - acceleration.x / omega2));
    const z: number =
      state.bias.z +
      gain *
        (result.pressure.z -
          (input.real?.z ?? result.center.z - acceleration.z / omega2));
    const size: number = Math.hypot(x, z);
    return {
      ...next,
      bias:
        size > PHYSICAL_STANCE_BALANCE_MARGIN
          ? { x: x * (PHYSICAL_STANCE_BALANCE_MARGIN / size), z: z * (PHYSICAL_STANCE_BALANCE_MARGIN / size) }
          : { x, z },
    };
  };
}
