/**
 * Bring the bytes of elements together by their place in the element, and within it
 * by their place among the numbers that belong together, or put them back.
 *
 * Signs, exponents and high bytes hardly change from one element to the next, so
 * side by side they make long runs.
 */
export function movePlanes(
  bytes: Uint8Array,
  size: number,
  stride: number,
  direction: "apart" | "together",
): Uint8Array<ArrayBuffer> {
  const moved: Uint8Array<ArrayBuffer> = new Uint8Array(bytes.length);
  const count: number = bytes.length / size;
  let plane: number = 0;
  for (let byte: number = 0; byte < size; ++byte)
    for (let first: number = 0; first < Math.min(stride, count); ++first)
      for (let i: number = first; i < count; i += stride, ++plane)
        if (direction === "apart") moved[plane] = bytes[i * size + byte]!;
        else moved[i * size + byte] = bytes[plane]!;
  return moved;
}
