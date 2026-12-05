import type { IQuaternionProductReader } from "./IQuaternionProductReader";
import { cardinal } from "./cardinal";
import { readQuaternionProduct } from "./readQuaternionProduct";
import { productX } from "./productX";
import { productY } from "./productY";
import { productZ } from "./productZ";
import { productW } from "./productW";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read a cardinal-left product on private own-data records. Exactly two
 * products remain per component, in their original relative order/sign. A
 * nonzero finite result is unchanged by omitted signed zeros; zero results
 * retain the complete original expression. Dense/nonfinite cases use read.
 */
export function prepareCardinalLeftQuaternionProduct(
  axis: IAutoMovieVector3,
): IQuaternionProductReader {
  const index: number | undefined = cardinal(axis);
  if (index === undefined) return readQuaternionProduct;
  if (index === 0)
    return <Result, Context>(
      a: IAutoMovieQuaternion,
      b: IAutoMovieQuaternion,
      visit: (
        x: number,
        y: number,
        z: number,
        w: number,
        context: Context,
      ) => Result,
      context: Context,
    ): Result => {
    if (a.y !== 0 || a.z !== 0) return readQuaternionProduct(a, b, visit, context);
    const x: number = a.w * b.x + a.x * b.w;
    const y: number = a.w * b.y - a.x * b.z;
    const z: number = a.w * b.z + a.x * b.y;
    const w: number = a.w * b.w - a.x * b.x;
    return visit(
      x !== 0 ? x : productX(a, b),
      y !== 0 ? y : productY(a, b),
      z !== 0 ? z : productZ(a, b),
      w !== 0 ? w : productW(a, b),
      context,
    );
  };
  if (index === 1)
    return <Result, Context>(
      a: IAutoMovieQuaternion,
      b: IAutoMovieQuaternion,
      visit: (
        x: number,
        y: number,
        z: number,
        w: number,
        context: Context,
      ) => Result,
      context: Context,
    ): Result => {
    if (a.z !== 0 || a.x !== 0) return readQuaternionProduct(a, b, visit, context);
    const x: number = a.w * b.x + a.y * b.z;
    const y: number = a.w * b.y + a.y * b.w;
    const z: number = a.w * b.z - a.y * b.x;
    const w: number = a.w * b.w - a.y * b.y;
    return visit(
      x !== 0 ? x : productX(a, b),
      y !== 0 ? y : productY(a, b),
      z !== 0 ? z : productZ(a, b),
      w !== 0 ? w : productW(a, b),
      context,
    );
  };
  return <Result, Context>(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
    visit: (
      x: number,
      y: number,
      z: number,
      w: number,
      context: Context,
    ) => Result,
    context: Context,
  ): Result => {
    if (a.x !== 0 || a.y !== 0) return readQuaternionProduct(a, b, visit, context);
    const x: number = a.w * b.x - a.z * b.y;
    const y: number = a.w * b.y + a.z * b.x;
    const z: number = a.w * b.z + a.z * b.w;
    const w: number = a.w * b.w - a.z * b.z;
    return visit(
      x !== 0 ? x : productX(a, b),
      y !== 0 ? y : productY(a, b),
      z !== 0 ? z : productZ(a, b),
      w !== 0 ? w : productW(a, b),
      context,
    );
  };
}
