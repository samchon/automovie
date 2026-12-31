import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";

/**
 * A box whose twelve edges are rounded while its faces stay flat between them.
 *
 * @param round Radius of the edges, a share of the box's shortest side below a half.
 * @param shape The four edges along the axis may have a radius of their own, in the same shares.
 */
export function roundedBox(
  round: number,
  { corner = round, along = "y" }: Readonly<{ corner?: number; along?: IDetailForm.Axis }> = {},
): IDetailForm.Dress {
  return {
    type: "finish",
    bodies: [
      {
        form: {
          type: "block",
          unit: "shortest",
          edge: scaled<never>(2, round),
          corner: scaled<never>(2, corner),
          axis: along,
        },
      },
    ],
  };
}
