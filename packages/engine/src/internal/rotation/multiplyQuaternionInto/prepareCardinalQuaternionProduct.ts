import { cardinal } from "./cardinal";
import { multiplyQuaternionInto } from "./multiplyQuaternionInto";
import { productW } from "./productW";
import { productX } from "./productX";
import { productY } from "./productY";
import { productZ } from "./productZ";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Classify two unchanged cardinal axes for private own-data factor records. A
 * dense, degenerate, nonfinite or same-axis pair returns the direct writer.
 * For supported actual factors, nonzero sole products equal the full formula;
 * zero results retain that component's original formula and signed-zero
 * terms.
 */
export function prepareCardinalQuaternionProduct(
  aAxis: IAutoMovieVector3,
  bAxis: IAutoMovieVector3,
): (
  target: IAutoMovieQuaternion,
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
) => void {
  const ai: number | undefined = cardinal(aAxis);
  const bi: number | undefined = cardinal(bAxis);
  if (ai === undefined || bi === undefined || ai === bi)
    return multiplyQuaternionInto;
  const ak: Component = COMPONENTS[ai]!;
  const bk: Component = COMPONENTS[bi]!;
  const ck: Component = COMPONENTS[3 - ai - bi]!;
  const sign: number = (ai + 1) % 3 === bi ? 1 : -1;
  const first: IComponentReader = PRODUCTS[ai]!;
  const second: IComponentReader = PRODUCTS[bi]!;
  const third: IComponentReader = PRODUCTS[3 - ai - bi]!;
  return (
    target: IAutoMovieQuaternion,
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): void => {
    const av: number = a[ak];
    const aw: number = a.w;
    const bv: number = b[bk];
    const bw: number = b.w;
    if (a[bk] !== 0 || a[ck] !== 0 || b[ak] !== 0 || b[ck] !== 0) {
      multiplyQuaternionInto(target, a, b);
      return;
    }
    const pa: number = av * bw;
    const pb: number = aw * bv;
    const pc: number = sign * (av * bv);
    const pw: number = aw * bw;

    const ra: number = pa !== 0 ? pa : first(a, b);
    const rb: number = pb !== 0 ? pb : second(a, b);
    const rc: number = pc !== 0 ? pc : third(a, b);
    const rw: number = pw !== 0 ? pw : productW(a, b);
    target[ak] = ra;
    target[bk] = rb;
    target[ck] = rc;
    target.w = rw;
  };
}

/**
 * The three vector-component labels in the Hamilton product's right-handed
 * order.
 */
const COMPONENTS: readonly ["x", "y", "z"] = ["x", "y", "z"];

/**
 * One component of the original complete product.
 */
type IComponentReader = (
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
) => number;

/**
 * The vector expressions by the index of their component.
 */
const PRODUCTS: readonly IComponentReader[] = [productX, productY, productZ];

/**
 * One Cartesian vector component, distinct from the quaternion scalar
 * component.
 */
type Component = "x" | "y" | "z";
