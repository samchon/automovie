/** A moment at a fixed second. */
export function momentAt(id: string, second: number) {
  return { type: "instant" as const, id, at: { type: "second" as const, second } };
}
