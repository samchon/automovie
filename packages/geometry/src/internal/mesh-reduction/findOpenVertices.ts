/** Mark each vertex of an edge that does not run once each way. */
export function findOpenVertices(
  faces: ArrayLike<number>,
  count: number,
): Uint8Array {
  const runs: Map<number, number> = new Map();
  const visit = (read: (a: number, b: number) => void): void => {
    for (let i: number = 0; i < faces.length; ++i)
      read(faces[i]!, faces[i % 3 === 2 ? i - 2 : i + 1]!);
  };
  visit((a, b) => runs.set(a * count + b, (runs.get(a * count + b) ?? 0) + 1));
  const open: Uint8Array = new Uint8Array(count);
  visit((a, b) => {
    if (runs.get(a * count + b) === 1 && runs.get(b * count + a) === 1) return;
    open[a] = 1;
    open[b] = 1;
  });
  return open;
}
