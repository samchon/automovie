import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";

/**
 * A box whose twelve edges are rounded while its faces stay flat between them.
 *
 * @param round Radius of the edges, a share of the box's shortest side below a half.
 * @param shape The four edges along the axis may have a radius of their own, and the upper
 *   end may rise to a crown, both in the same shares.
 */
export function roundedBox(
  round: number,
  { corner = round, crown = 0, along = "y" }: Readonly<{
    corner?: number;
    crown?: number;
    along?: IDetailForm.Axis;
  }> = {},
): IDetailForm.Dress {
  return <D extends string>({ size: { x, y, z }, middle }: IDetailForm.ICell<D>): IDetailForm.Form<D> => {
    const shortest = {
      operator: "min", left: x, right: { operator: "min", left: y, right: z },
    } as const;
    const form = Sketch.padded<D>({
      width: x,
      height: y,
      depth: z,
      round: scaled(round, shortest),
      corner: scaled(corner, shortest),
      ...(crown === 0 ? {} : { crown: scaled(crown, shortest) }),
      along,
    });
    return middle === undefined ? form : Sketch.group<D>([{ form, offset: { y: middle } }]);
  };
}
