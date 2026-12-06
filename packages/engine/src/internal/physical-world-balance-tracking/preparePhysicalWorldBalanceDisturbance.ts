import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { IPhysicalWorldBalanceDisturbance } from "./IPhysicalWorldBalanceDisturbance";
import type { IPhysicalWorldBalanceDisturbancePush } from "./IPhysicalWorldBalanceDisturbancePush";
import { length } from "../vectors/vector3";
import { prepareFirstAtOrAfter } from "../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import { scale as scaleVector3 } from "../vectors/vector3";

/** Prepare a body's stated pushes, each read on the substep after its cache interval's first (preparePhysicalDisturbanceSpan). */
export function preparePhysicalWorldBalanceDisturbance(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
): (t: number) => IPhysicalWorldBalanceDisturbance {
  const substeps: number = input.substeps!;
  const rate: number = input.rate * substeps;
  const scale: number =
    (body.mode.kind === "exaggerated" ? body.mode.impulse : 1) /
    body.profile.mass;
  const pushes: IPhysicalWorldBalanceDisturbancePush[] = input.impulses
    .filter(
      (impulse: (typeof input.impulses)[number]): boolean =>
        impulse.body === body.id &&
        length(impulse.impulse) > 0,
    )
    .map((impulse: (typeof input.impulses)[number]): IPhysicalWorldBalanceDisturbancePush => {
      const tick: number = (impulse.step - 1) * substeps + 2;
      return {
        tick,
        push: {
          seconds: tick / rate,
          velocity: scaleVector3(impulse.impulse, scale),
        },
      };
    });
  const ticks: number[] = pushes
    .map(({ tick }): number => tick)
    .sort((first, second): number => first - second);
  const atOrAfter: (tick: number) => number =
    prepareFirstAtOrAfter(
      ticks.length,
      (index: number): number => ticks[index]!,
    );
  return (t: number): IPhysicalWorldBalanceDisturbance => {
    const tick: number = Math.round(t * rate);
    if (ticks[atOrAfter(tick)] !== tick) return {};
    return {
      disturbance: {
        pushes: pushes
          .filter((push: IPhysicalWorldBalanceDisturbancePush): boolean => push.tick > tick)
          .map(
            ({
              push,
            }: IPhysicalWorldBalanceDisturbancePush): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush =>
              push,
          ),
      },
    };
  };
}
