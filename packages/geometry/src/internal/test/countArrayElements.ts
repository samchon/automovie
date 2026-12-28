/** Count the elements of the `Float64Array`s and `Int32Array`s that a run makes anew. */
export function countArrayElements(run: () => void): number {
  const floats: Float64ArrayConstructor = globalThis.Float64Array;
  const integers: Int32ArrayConstructor = globalThis.Int32Array;
  let count: number = 0;
  const counted = <T extends Float64ArrayConstructor | Int32ArrayConstructor>(real: T): T =>
    new Proxy(real, {
      construct: (target: T, args: unknown[]): object => {
        const made: { length: number } = Reflect.construct(target, args);
        count += made.length;
        return made;
      },
    });
  globalThis.Float64Array = counted(floats);
  globalThis.Int32Array = counted(integers);
  try {
    run();
  } finally {
    globalThis.Float64Array = floats;
    globalThis.Int32Array = integers;
  }
  return count;
}
