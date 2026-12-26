/**
 * Read what a view shows of its buffer, whatever properties were laid over it.
 *
 * It throws for a `DataView` whose buffer was given away. A typed array then has no length.
 */
export function readView(view: ArrayBufferView): {
  /** Name of its constructor, such as `Float32Array`. */
  readonly brand: string;
  readonly buffer: ArrayBufferLike;
  readonly byteOffset: number;
  readonly byteLength: number;
} {
  // Of a view that is no typed array the tag is absent, and nothing is thrown.
  const brand: string | undefined = TAG.call(view);
  const read = brand === undefined ? VIEW : TYPED;
  return {
    brand: brand ?? "DataView",
    buffer: read.buffer.call(view),
    byteOffset: read.byteOffset.call(view),
    byteLength: read.byteLength.call(view),
  };
}

const TYPED_ARRAY: object = Object.getPrototypeOf(Uint8Array.prototype);
const TAG: () => string | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY, Symbol.toStringTag)!.get!;
const [TYPED, VIEW] = [TYPED_ARRAY, DataView.prototype].map((prototype) => ({
  buffer: Object.getOwnPropertyDescriptor(prototype, "buffer")!.get! as () => ArrayBufferLike,
  byteOffset: Object.getOwnPropertyDescriptor(prototype, "byteOffset")!.get! as () => number,
  byteLength: Object.getOwnPropertyDescriptor(prototype, "byteLength")!.get! as () => number,
})) as [IGetters, IGetters];

interface IGetters {
  readonly buffer: () => ArrayBufferLike;
  readonly byteOffset: () => number;
  readonly byteLength: () => number;
}
