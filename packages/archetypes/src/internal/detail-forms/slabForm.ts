import type { IDetailForm } from "./IDetailForm";

/**
 * A board, case or key cut to its outline seen along an axis, whose edge is drawn from one
 * face to the other.
 *
 * @param edge Shares of the thickness from the lower end, each with the shares of the
 *   outline that stand there along the section's two axes. The second is the first where absent.
 * @param holes Outlines of the holes through it, which keep their size.
 */
export function slabForm(
  axis: IDetailForm.Axis,
  outline: IDetailForm.Outline,
  edge: readonly (readonly [at: number, u: number, v?: number])[],
  holes: readonly IDetailForm.Outline[] = [],
): IDetailForm.Dress {
  return {
    type: "finish",
    bodies: [{
      form: {
        type: "drawn",
        axis,
        stations: edge.map(([at, u, v = u], index) => ({
          at,
          ...(index === 0 && { section: { type: "polygon" as const, points: outline } }),
          scale: [u, v],
        })),
        ...(holes.length && { hollows: holes.map((points) => ({ section: { type: "polygon" as const, points } })) }),
      },
    }],
  };
}
