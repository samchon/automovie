/**
 * Map finite binary64 values to and from bigint indices in numeric order.
 *
 * Adjacent values get adjacent indices, so bisecting indices bisects the
 * representable values. Both zeros share one index.
 */
export function binary64TimeGrid(): IBinary64TimeGrid {
  const view: DataView = new DataView(new ArrayBuffer(8));
  const sign: bigint = 1n << 63n;
  return {
    index(t: number): bigint {
      view.setFloat64(0, t);
      const bits: bigint = view.getBigUint64(0);
      return bits < sign ? sign + bits : 2n * sign - bits;
    },
    time(index: bigint): number {
      view.setBigUint64(0, index >= sign ? index - sign : 2n * sign - index);
      return view.getFloat64(0);
    },
  };
}

/** Conversions between binary64 values and their grid indices. */
interface IBinary64TimeGrid {
  index(t: number): bigint;
  time(index: bigint): number;
}
