import { AutoMovieCoreModelCompiler } from "@automovie/core";

/**
 * A fixed length or mass plus drawn sizes, each times a fixed factor, computed
 * by the model compiler. A size the draw lacks gives `NaN`, as arithmetic on it
 * would, so the compiler reports it as a finding instead of throwing here.
 *
 * @param fixed The part that no draw changes.
 * @param drawn Each drawn size's factor and value.
 */
export function sumDrawnSizes(
  fixed: number,
  ...drawn: readonly (readonly [factor: number, size: number])[]
): number {
  if (drawn.some(([, size]) => !Number.isFinite(size))) return Number.NaN;
  return AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: fixed },
        ...drawn.map(([factor], index) => ({
          factor,
          powers: { [`size${index}`]: 1 },
        })),
      ],
    },
    Object.fromEntries(drawn.map(([, size], index) => [`size${index}`, size])),
  );
}
