
import type { IBody as IPalmSagittaBody } from "./palm-sagitta/IBody";
import { PALM_BREADTH as PALM_SAGITTA_PALM_BREADTH } from "./palm-sagitta/PALM_BREADTH";

/**
 * How far a flat palm laid along a thigh must stand off the skin at its middle
 * so its sides clear the thigh's curve: the sagitta of half the palm's breadth
 * on the thigh's radius, `h^2 / (2 r)`. A depth read along the normal at the
 * palm's middle does not see the curve falling away under the thumb and the
 * little finger, which then enter the thigh.
 * Parameter body: The hand's length and the thigh's radius.
 * Returns: The lift, metres.
 */
export function palmSagitta(body: IPalmSagittaBody): number {
  const half: number = (PALM_SAGITTA_PALM_BREADTH * body.measure.hand) / 2;
  return (half * half) / (2 * body.measure.thighRadius);
}
