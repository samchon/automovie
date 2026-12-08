import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import type { IStaggerRecoveryFoot } from "./stagger-recover/IStaggerRecoveryFoot";

/** Read each side's latest landed plant, copying both per-sample foot records. */
export function readStaggerStandingFeet(
  schedule: Readonly<Record<AutoMovieHumanSide, IStaggerRecoveryFoot>>,
  initial: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalPlant>>,
  landings: readonly IStaggerDorsalPlant[],
  t: number,
): Record<AutoMovieHumanSide, IStaggerDorsalPlant> {
  const left: number | undefined = schedule.left.landed(t);
  const leftFoot: IStaggerDorsalPlant = left === undefined
    ? initial.left
    : landings[left]!;
  const leftPlant: IStaggerDorsalPlant = { ...leftFoot };
  const right: number | undefined = schedule.right.landed(t);
  const rightFoot: IStaggerDorsalPlant = right === undefined
    ? initial.right
    : landings[right]!;
  return { left: leftPlant, right: { ...rightFoot } };
}
