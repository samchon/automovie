/**
 * Faces of a contour that lie turned over against the normals of their
 * vertices. A quad counts when it holds a turned triangle whichever way it splits.
 */
export function findTurnedLoftFaces({ positions, normals, faces }: {
  readonly positions: readonly number[];
  readonly normals: readonly number[];
  readonly faces: readonly (readonly number[])[];
}): readonly (readonly number[])[] {
  const back = (a: number, b: number, c: number): boolean => {
    const from = (id: number, k: number): number =>
      positions[3 * id + k]! - positions[3 * a + k]!;
    let facing: number = 0;
    for (let k = 0; k < 3; ++k) {
      const [i, j]: [number, number] = [(k + 1) % 3, (k + 2) % 3];
      facing +=
        (from(b, i) * from(c, j) - from(b, j) * from(c, i)) *
        (normals[3 * a + k]! + normals[3 * b + k]! + normals[3 * c + k]!);
    }
    return facing <= 0;
  };
  return faces.filter((face) => {
    const [a, b, c, d] = face as readonly [
      number,
      number,
      number,
      number | undefined,
    ];
    if (d === undefined) return back(a, b, c);
    return (
      (back(a, b, c) || back(a, c, d)) && (back(b, c, d) || back(b, d, a))
    );
  });
}
