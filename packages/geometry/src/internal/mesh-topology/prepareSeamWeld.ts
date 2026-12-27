/**
 * Prepare the numbering of places, so that the corners into which a seam splits one place
 * share a number.
 *
 * Seam corners are copies of one place that stored coordinates may round apart. Binary32
 * parts them by at most 0.12 micrometres within 2 m of the origin, so two corners stand at
 * one place where their coordinates round to the same whole micrometres.
 *
 * @param expected Places that are expected, from which the table starts to grow.
 * @returns The number of a place, counted from 0 in the order in which places are first asked.
 */
export function prepareSeamWeld(
  expected: number,
): (x: number, y: number, z: number) => number {
  const cells: number[] = [];
  const target: number = Math.max(16, 2 * expected);
  let capacity: number = 16;
  while (capacity < target) capacity *= 2;
  let slots: Int32Array = new Int32Array(capacity).fill(-1);

  return (x: number, y: number, z: number): number => {
    const [a, b, c]: readonly [number, number, number] = [
      Math.round(x * CELLS_PER_METRE),
      Math.round(y * CELLS_PER_METRE),
      Math.round(z * CELLS_PER_METRE),
    ];
    const count: number = cells.length / 3;
    if (2 * count >= slots.length) grow();
    let slot: number = startOf(a, b, c);
    for (; slots[slot]! >= 0; slot = (slot + 1) & (slots.length - 1)) {
      const at: number = 3 * slots[slot]!;
      if (cells[at] === a && cells[at +
        1] === b && cells[at +
        2] === c)
        return slots[slot]!;
    }
    slots[slot] = count;
    cells.push(a, b, c);
    return count;
  };

  function startOf(a: number, b: number, c: number): number {
    return (Math.imul(a, 73856093) ^
      Math.imul(b, 19349663) ^
      Math.imul(c, 83492791)) &
      (slots.length -
      1);
  }

  function grow(): void {
    slots = new Int32Array(2 * slots.length).fill(-1);
    for (let at: number = 0; at < cells.length; at += 3) {
      let slot: number = startOf(cells[at]!, cells[at + 1]!, cells[at + 2]!);
      while (slots[slot]! >= 0) slot = (slot + 1) & (slots.length - 1);
      slots[slot] = at / 3;
    }
  }
}

/** Cells in a metre along each axis: one for each micrometre. */
const CELLS_PER_METRE: number = 1e6;
