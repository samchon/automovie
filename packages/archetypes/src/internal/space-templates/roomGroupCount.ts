/** A keyed room group needs one copy per entry of a nonempty JavaScript array. */
export function roomGroupCount(name: "stations" | "tables" | "desks", count: number): number {
  if (!Number.isInteger(count) || count < 1 || count > 0xffffffff)
    throw new RangeError(`${name} must be a positive array length, received ${count}.`);
  return count;
}
