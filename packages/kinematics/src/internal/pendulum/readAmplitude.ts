import type { IAmplitude } from "./IAmplitude";

/** Read Jacobi's amplitude at an argument, radians. */
export function readAmplitude(
  { scale, ratios }: IAmplitude,
  argument: number,
): number {
  return ratios.reduceRight(
    (phase: number, ratio: number): number => (phase + Math.asin(ratio * Math.sin(phase))) / 2,
    scale * argument,
  );
}
