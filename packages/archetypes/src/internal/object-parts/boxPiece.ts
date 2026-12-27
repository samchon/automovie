import { paddedBody } from "../detail-forms/paddedBody";
import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";

/**
 * A box about its own middle.
 *
 * @param size Its width along `X`, height along `Y` and depth along `Z`, metres.
 * @param more Its place, matter and mass, and the edges that high detail softens: `bevel`
 *   cuts every edge back so far, metres. `slab` rounds a plate, whose thickness lies along
 *   `along`, with `corner`, the radius of its outline, and `round`, that of its rims.
 */
export function boxPiece(
  size: IObjectPart.Point,
  more: Omit<IObjectPart.IPiece, "shape" | "volume" | "drawing"> & {
    readonly bevel?: IObjectPart.Measure;
    readonly slab?: {
      readonly along: "x" | "y" | "z";
      readonly corner: IObjectPart.Measure;
      readonly round: IObjectPart.Measure;
    };
  },
): IObjectPart.IPiece {
  const [width, height, depth] = size;
  const { bevel, slab, ...rest } = more;
  return {
    ...rest,
    shape: { type: "box", width, height, depth },
    volume: product<string>(width, height, depth),
    ...(bevel !== undefined
      ? { drawing: { type: "bevel", width, height, depth, inset: bevel } }
      : {}),
    ...(slab !== undefined
      ? { drawing: paddedBody<string>({ width, height, depth, ...slab }) }
      : {}),
  };
}
