/** Read a field of the tile along the three axes at a rest point. */
export function projectHumanMicroRelief(
  field: ArrayLike<number>,
  size: number,
  pixel: number,
  point: readonly number[],
  normal: readonly number[],
): number {
  const edge: number = pixel * size;
  function at(x: number, y: number): number {
    return (x & (size - 1)) + size * (y & (size - 1));
  }
  function read(u: number, v: number): number {
    const x: number = u / pixel;
    const y: number = v / pixel;
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    return mix(
      mix(field[at(i, j)]!, field[at(i + 1, j)]!, x - i),
      mix(field[at(i, j + 1)]!, field[at(i + 1, j + 1)]!, x - i),
      y - j,
    );
  }
  const [x, y, z]: readonly number[] = point;
  const forward: number = square(square(normal[0]!));
  const up: number = square(square(normal[1]!));
  const right: number = square(square(normal[2]!));
  // The source faces forward along its third axis, this package along its first.
  const sum: number =
    (forward === 0 ? 0 : forward * read(z!, y!)) +
    (up === 0 ? 0 : up * read(z! - 0.084 * edge, x! - 0.084 * edge)) +
    (right === 0 ? 0 : right * read(x! + 0.321 * edge, y! + 0.321 * edge));
  return sum / (forward + up + right);
}

function mix(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

function square(value: number): number {
  return value * value;
}
