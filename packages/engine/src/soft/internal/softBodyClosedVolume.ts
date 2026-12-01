/*
 * The signed volume a closed lattice encloses, cubic metres.
 *
 * Six times the volume is the sum over the closed surface's triangles of
 * `(x1 × x2) · x3` (JoltPhysics 7f019b7,
 * `Jolt/Physics/SoftBody/SoftBodyMotionProperties.cpp`,
 * `GetVolumeTimesSix`, MIT). The surface is the lattice's quads with its
 * last column joined to its first, each split along its diagonal, and each end
 * row closed by a fan about the row's mean point: a tube's cap, or a sphere's
 * pole where its end row gathers. Its outside is where the columns turn
 * right-handedly about the direction the rows advance; a lattice turning the
 * other way is inside-out and reads negative.
 *
 * Particles are row-major, `position[3 * (row * columns + column)]`.
 */
export function softBodyClosedVolume(
  columns: number,
  rows: number,
  position: ArrayLike<number>,
): number {
  let six: number = 0;
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const a: number = row * columns + column;
      const b: number = row * columns + ((column + 1) % columns);
      // The quad a, b, c, d runs right-handedly about its outward normal.
      six +=
        triple(position, a, b, b + columns) +
        triple(position, a, b + columns, a + columns);
    }
  return (
    (six +
      cap(columns, position, 0, -1) +
      cap(columns, position, rows - 1, 1)) /
    6
  );
}

/*
 * Six times the volume of the tetrahedron the origin and three particles
 * span: `(x1 × x2) · x3`.
 */
function triple(
  position: ArrayLike<number>,
  first: number,
  second: number,
  third: number,
): number {
  const ax: number = position[3 * first]!;
  const ay: number = position[3 * first + 1]!;
  const az: number = position[3 * first + 2]!;
  const bx: number = position[3 * second]!;
  const by: number = position[3 * second + 1]!;
  const bz: number = position[3 * second + 2]!;
  return (
    (ay * bz - az * by) * position[3 * third]! +
    (az * bx - ax * bz) * position[3 * third + 1]! +
    (ax * by - ay * bx) * position[3 * third + 2]!
  );
}

/*
 * Six times the volume an end row's fan about its mean point adds. The first
 * row's outside faces back along the rows, so its fan turns the other way
 * (`sense` -1) from the last row's (+1).
 */
function cap(
  columns: number,
  position: ArrayLike<number>,
  row: number,
  sense: number,
): number {
  let mx: number = 0;
  let my: number = 0;
  let mz: number = 0;
  for (let column: number = 0; column < columns; ++column) {
    mx += position[3 * (row * columns + column)]!;
    my += position[3 * (row * columns + column) + 1]!;
    mz += position[3 * (row * columns + column) + 2]!;
  }
  mx /= columns;
  my /= columns;
  mz /= columns;
  let six: number = 0;
  for (let column: number = 0; column < columns; ++column) {
    const a: number = 3 * (row * columns + column);
    const b: number = 3 * (row * columns + ((column + 1) % columns));
    // (m × a) · b, the fan triangle m, a, b.
    six +=
      (my * position[a + 2]! - mz * position[a + 1]!) * position[b]! +
      (mz * position[a]! - mx * position[a + 2]!) * position[b + 1]! +
      (mx * position[a + 1]! - my * position[a]!) * position[b + 2]!;
  }
  return sense * six;
}
