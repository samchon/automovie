/**
 * Prepare the numbering of places, so that the corners into which a seam splits one place
 * share a number.
 *
 * Seam corners are copies of one place that stored coordinates may round apart. Two
 * neighbouring binary32 numbers part by at most 2^-23 of their size, above the least normal
 * one. So a corner gets the number of the first place within that share of the largest
 * coordinate asked so far, along each axis. This covers the rounding of the corner itself in
 * whatever order the corners come. A corner farther from every known place starts a new one.
 *
 * The largest coordinate can still grow and join more, so ask each corner once and keep its
 * number.
 *
 * @param expected Places that are expected, from which the table starts to grow.
 * @returns The number of a place, counted from 0 in the order in which places are first asked.
 */
export function prepareSeamWeld(
  expected: number,
): (x: number, y: number, z: number) => number {
  const places: number[] = [];
  const target: number = Math.max(16, 2 * expected);
  let capacity: number = 16;
  while (capacity < target) capacity *= 2;
  let slots: Int32Array = new Int32Array(capacity).fill(-1);
  let reach: number = 0;
  /** The largest coordinate that the width of the cells allows for. */
  let covered: number = 0;
  let width: number = Number.MIN_VALUE;

  return (x: number, y: number, z: number): number => {
    reach = Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
    const count: number = places.length / 3;
    const full: boolean = 2 * count >= slots.length;
    if (reach > covered || full) {
      if (reach > covered) {
        covered = 2 * reach;
        width = Math.max(Number.MIN_VALUE, covered / CELLS);
      }
      slots = full ? new Int32Array(2 * slots.length).fill(-1) : slots.fill(-1);
      for (let number: number = 0; number < count; ++number) insert(number);
    }

    // The bounds and the cells round without changing an order, so a place within the bounds
    // always lies in one of the cells from the lower to the upper bound.
    const distance: number = reach * BINARY32_STEP;
    const lowX: number = x - distance;
    const lowY: number = y - distance;
    const lowZ: number = z - distance;
    const highX: number = x + distance;
    const highY: number = y + distance;
    const highZ: number = z + distance;
    const endA: number = cellOf(highX);
    const endB: number = cellOf(highY);
    const endC: number = cellOf(highZ);
    let found: number = count;
    for (let a: number = cellOf(lowX); a <= endA; ++a)
      for (let b: number = cellOf(lowY); b <= endB; ++b)
        for (let c: number = cellOf(lowZ); c <= endC; ++c)
          for (
            let slot: number = startOf(a, b, c);
            slots[slot]! >= 0;
            slot = (slot + 1) & (slots.length - 1)
          ) {
            const number: number = slots[slot]!;
            const at: number = 3 * number;
            if (
              number < found &&
              places[at]! >= lowX && places[at]! <= highX &&
              places[at + 1]! >= lowY && places[at + 1]! <= highY &&
              places[at + 2]! >= lowZ && places[at + 2]! <= highZ
            )
              found = number;
          }
    if (found === count) {
      places.push(x, y, z);
      insert(count);
    }
    return found;
  };

  function cellOf(coordinate: number): number {
    return Math.round(coordinate / width);
  }

  function startOf(a: number, b: number, c: number): number {
    return (Math.imul(a, 73856093) ^
      Math.imul(b, 19349663) ^
      Math.imul(c, 83492791)) &
      (slots.length -
      1);
  }

  function insert(number: number): void {
    const at: number = 3 * number;
    let slot: number = startOf(
      cellOf(places[at]!),
      cellOf(places[at + 1]!),
      cellOf(places[at + 2]!),
    );
    while (slots[slot]! >= 0) slot = (slot + 1) & (slots.length - 1);
    slots[slot] = number;
  }
}

/** The largest distance of two neighbouring binary32 numbers, as a share of their size. */
const BINARY32_STEP: number = 1 / 8_388_608;

/**
 * Cells from zero to the largest coordinate that they allow for. Each is at least 128
 * joining distances wide, so few corners look beyond their own cell. The numbers do not
 * depend on this count.
 */
const CELLS: number = 65_536;
