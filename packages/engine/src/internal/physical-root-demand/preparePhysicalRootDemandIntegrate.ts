import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalRootDemand } from "../../physics/AutoMovieEnginePhysicalRootDemand";
import type { AutoMovieEnginePhysicalStanceBalance } from "../../physics/AutoMovieEnginePhysicalStanceBalance";
import { add } from "../vectors/vector3";
import { preparePhysicalStanceBalanceIntegrate } from "../physical-stance/preparePhysicalStanceBalanceIntegrate";
import { scale } from "../vectors/vector3";

/** Prepare the centre-of-pressure integral after a root demand step. */
export function preparePhysicalRootDemandIntegrate(
  dt: number,
): (
  input: AutoMovieEnginePhysicalRootDemand.IIntegrateInput,
) => AutoMovieEnginePhysicalStanceBalance.IIntegral {
  const advance: ReturnType<
    typeof AutoMovieEnginePhysicalStanceBalance.prepareIntegrate
  > = preparePhysicalStanceBalanceIntegrate(dt);
  return (
    input: AutoMovieEnginePhysicalRootDemand.IIntegrateInput,
  ): AutoMovieEnginePhysicalStanceBalance.IIntegral => {
    const { integral } = input;
    const swung: string | undefined =
    input.swinging.length > 0 ? input.swinging.join("+") : undefined;
    let weight: number = 0;
    let realized: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const support of input.supports)
    if (support.pressure && support.impulse > 0) {
      weight += support.impulse;
      realized = add(
        realized,
        scale(support.pressure, support.impulse),
      );
    }
    return {
    ...advance({
    state: integral,
    result: input.stance,
    frozen:
      input.stance.clamped ||
      !!input.pushed ||
      input.swinging.length > 0 ||
      weight <= 0 ||
      input.feet.some(
        (foot: AutoMovieEnginePhysicalRootDemand.IIntegrateInputFoot): boolean =>
          foot.flat < 1 || foot.bearing < 1,
      ),
    reset: integral.swing !== swung,
    ...(weight > 0
      ? { real: scale(realized, 1 / weight) }
      : {}),
    }),
    swing: swung,
    command: {
      x: input.stance.pressure.x,
      z: input.stance.pressure.z,
    },
  };
  };
}
