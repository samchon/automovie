import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

/*
 * One product, refused where it overflows binary64.
 */
export function worldTotalProduct(left: number, right: number): number {
  const product: number = left * right;
  if (AutoMovieGeometryMath.overflowsBinary64(product))
    throw new Error("The world total2 overflows binary64.");
  return product;
}
