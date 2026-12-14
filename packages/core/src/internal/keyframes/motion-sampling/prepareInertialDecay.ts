import type { IInertialDecay } from "./IInertialDecay";

/** Fit the quintic inertialization decay of an offset and velocity. */
export function prepareInertialDecay(
  offset: number,
  velocity: number,
  duration: number,
  through: boolean | undefined,
): IInertialDecay {
  if (duration <= 0)
    throw new Error("Inertialization needs a positive duration");
  const end: number =
    !through && offset * velocity < 0
      ? Math.min(duration, (-5 * offset) / velocity)
      : duration;
  if (end <= 0) return { end: 0, b: 0, c: 0 };
  const end4: number = end * end * end * end;
  return {
    end,
    b: (5 * offset + velocity * end) / end4,
    c: -(4 * offset + velocity * end) / (end4 * end),
  };
}
