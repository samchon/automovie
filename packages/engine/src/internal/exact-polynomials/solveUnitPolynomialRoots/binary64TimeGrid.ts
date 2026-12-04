/** Orders finite seconds by their bits for bisection, with a single zero. */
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

interface IBinary64TimeGrid {
  index(t: number): bigint;
  time(index: bigint): number;
}
