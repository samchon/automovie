/*
 * Prepare the signed volume a closed lattice encloses, cubic metres.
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
export function prepareSoftBodyClosedVolume(
  columns: number,
  rows: number,
): (position: ArrayLike<number>) => number {
  const quads: IQuad[] = [];
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const a: number = row * columns + column;
      const b: number = row * columns + ((column + 1) % columns);
      // The quad a, b, c, d runs right-handedly about its outward normal.
      quads.push({
        first: prepareTriple(a, b, b + columns),
        second: prepareTriple(a, b + columns, a + columns),
      });
    }
  const firstRow: (position: ArrayLike<number>) => number = prepareCap(
    columns,
    0,
    -1,
  );
  const lastRow: (position: ArrayLike<number>) => number = prepareCap(
    columns,
    rows - 1,
    1,
  );
  return (position: ArrayLike<number>): number => {
    let six: number = 0;
    for (const quad of quads) six += quad.first(position) + quad.second(position);
    return (six + firstRow(position) + lastRow(position)) / 6;
  };
}

/*
 * One quad's two triangles.
 */
interface IQuad {
  first: (position: ArrayLike<number>) => number;
  second: (position: ArrayLike<number>) => number;
}

/*
 * Prepare six times the volume of the tetrahedron the origin and three
 * particles span: `(x1 × x2) · x3`.
 */
function prepareTriple(
  first: number,
  second: number,
  third: number,
): (position: ArrayLike<number>) => number {
  const a: number = 3 * first;
  const b: number = 3 * second;
  const c: number = 3 * third;
  return (position: ArrayLike<number>): number => {
    const ax: number = position[a]!;
    const ay: number = position[a + 1]!;
    const az: number = position[a + 2]!;
    const bx: number = position[b]!;
    const by: number = position[b + 1]!;
    const bz: number = position[b + 2]!;
    return (
      (ay * bz - az * by) * position[c]! +
      (az * bx - ax * bz) * position[c + 1]! +
      (ax * by - ay * bx) * position[c + 2]!
    );
  };
}

/*
 * Prepare six times the volume an end row's fan about its mean point adds. The
 * first row's outside faces back along the rows, so its fan turns the other way
 * (`sense` -1) from the last row's (+1).
 */
function prepareCap(
  columns: number,
  row: number,
  sense: number,
): (position: ArrayLike<number>) => number {
  // Each column's particle and the next one's, around the row.
  const here: number[] = [];
  const next: number[] = [];
  for (let column: number = 0; column < columns; ++column) {
    here.push(3 * (row * columns + column));
    next.push(3 * (row * columns + ((column + 1) % columns)));
  }
  return (position: ArrayLike<number>): number => {
    let mx: number = 0;
    let my: number = 0;
    let mz: number = 0;
    for (const a of here) {
      mx += position[a]!;
      my += position[a + 1]!;
      mz += position[a + 2]!;
    }
    mx /= columns;
    my /= columns;
    mz /= columns;
    let six: number = 0;
    for (const [column, a] of here.entries()) {
      const b: number = next[column]!;
      // (m × a) · b, the fan triangle m, a, b.
      six +=
        (my * position[a + 2]! - mz * position[a + 1]!) * position[b]! +
        (mz * position[a]! - mx * position[a + 2]!) * position[b + 1]! +
        (mx * position[a + 1]! - my * position[a]!) * position[b + 2]!;
    }
    return sense * six;
  };
}
