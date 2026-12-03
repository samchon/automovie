import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Write the original Hamilton product a*b into one caller-owned quaternion.
 * Compute X/Y/Z/W before publishing any field, so target may alias an input. No
 * normalization or unit premise changes the raw product's rounding.
 * Parameter target: Mutable output whose previous components are not read.
 * Parameter a: Outer, later quaternion in the engine's glTF component order.
 * Parameter b: Inner, earlier quaternion; all source reads precede target writes.
 */
export function multiplyQuaternionInto(
  target: IAutoMovieQuaternion,
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): void {
  const x: number = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
  const y: number = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
  const z: number = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
  const w: number = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
  target.x = x;
  target.y = y;
  target.z = z;
  target.w = w;
}

/*
 * Fixed support metadata for actual OnBasis private inner/outer products.
 */
export namespace multiplyQuaternionInto {
  /*
   * Read all four completed raw Hamilton components without an output record.
   */
  export function read<Result, Context>(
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
  ): Result {
    const x: number = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
    const y: number = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
    const z: number = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
    const w: number = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
    return visit(x, y, z, w, context);
  }

  /*
   * Read a cardinal-left product on private own-data records. Exactly two
   * products remain per component, in their original relative order/sign. A
   * nonzero finite result is unchanged by omitted signed zeros; zero results
   * retain the complete original expression. Dense/nonfinite cases use read.
   */
  export function prepareCardinalLeft(
    axis: IAutoMovieVector3,
  ): multiplyQuaternionInto.IQuaternionProductReader {
    const index: number | undefined = cardinal(axis);
    if (index === undefined) return read;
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
        if (a.y !== 0 || a.z !== 0) return read(a, b, visit, context);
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
        if (a.z !== 0 || a.x !== 0) return read(a, b, visit, context);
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
      if (a.x !== 0 || a.y !== 0) return read(a, b, visit, context);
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

  /*
   * Classify two unchanged cardinal axes for private own-data factor records. A
   * dense, degenerate, nonfinite or same-axis pair returns the direct writer.
   * For supported actual factors, nonzero sole products equal the full formula;
   * zero results retain that component's original formula and signed-zero
   * terms.
   */
  export function prepareCardinal(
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

  /*
   * A raw Hamilton product read without an output record.
   */
  export type IQuaternionProductReader = <Result, Context>(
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
  ) => Result;
}

/*
 * The three vector-component labels in the Hamilton product's right-handed
 * order.
 */
const COMPONENTS: readonly ["x", "y", "z"] = ["x", "y", "z"];

/*
 * Exact finite single-component support; no magnitude normalization or axis
 * tolerance.
 */
function cardinal(axis: IAutoMovieVector3): number | undefined {
  const x: number = axis.x;
  const y: number = axis.y;
  const z: number = axis.z;
  if (x !== 0 && y === 0 && z === 0) return 0;
  if (x === 0 && y !== 0 && z === 0) return 1;
  return x === 0 && y === 0 && z !== 0 ? 2 : undefined;
}

/*
 * One component of the original complete product.
 */
type IComponentReader = (
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
) => number;

/*
 * The original complete expressions, used whenever the sole product of their
 * component is zero.
 */
function productX(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
}

function productY(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
}

function productZ(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
}

function productW(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
}

/*
 * The vector expressions by the index of their component.
 */
const PRODUCTS: readonly IComponentReader[] = [productX, productY, productZ];

/*
 * One Cartesian vector component, distinct from the quaternion scalar
 * component.
 */
type Component = "x" | "y" | "z";
