import type { IInertialDecay } from "./IInertialDecay";
import { prepareInertialDecay } from "./prepareInertialDecay";

/** Sample the offset alone when the consumer only places a frame. */
export function prepareInertialValue(
  offset: number,
  velocity: number,
  duration: number,
  through: boolean,
): (t: number) => number {
  const { end, b, c }: IInertialDecay = prepareInertialDecay(
    offset,
    velocity,
    duration,
    through,
  );
  if (end <= 0) return (): number => 0;
  return (t: number): number => {
    if (t >= end) return 0;
    const s: number = end - Math.max(0, t);
    return s * s * s * s * (b + c * s);
  };
}
