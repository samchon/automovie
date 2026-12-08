import type { IClohessyWiltshire } from "./IClohessyWiltshire";

/** Prepare the transition of a circular target orbit, including its zero-rate limit. */
export function prepareClohessyWiltshire(
  rate: number,
): (t: number) => IClohessyWiltshire {
  if (rate === 0)
    return (t: number): IClohessyWiltshire => ({
      cosine: 1,
      deficit: 0,
      sine: t,
      coupling: 0,
      drift: 0,
      ahead: t,
    });
  const inverse: number = 1 / rate;
  return (t: number): IClohessyWiltshire => {
    const angle: number = rate * t;
    const sine: number = Math.sin(angle);
    const deficit: number = 2 * Math.sin(angle / 2) ** 2;
    const shifted: number = sine - angle;
    return {
      cosine: Math.cos(angle),
      deficit,
      sine: sine * inverse,
      coupling: 2 * deficit * inverse,
      drift: 6 * shifted,
      ahead: t + 4 * shifted * inverse,
    };
  };
}
