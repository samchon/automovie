/**
 * Hex digits of `bytes[from]` toward `to` (exclusive), in either direction.
 */
export function hexBytes(bytes: Uint8Array, from: number, to: number): string {
  const direction: number = to > from ? 1 : -1;
  let text: string = "";
  for (let index: number = from; index !== to; index += direction)
    text += bytes[index]!.toString(16).padStart(2, "0");
  return text;
}
