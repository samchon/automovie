/** Recover authored object fields and numeric slots from a geometry validator path. */
export function findingSegments(path: string): (string | number)[] {
  const segments: (string | number)[] = [];
  for (const match of path.matchAll(/\.([\w$-]+)|\[(\d+)\]/gu))
    segments.push(match[1] ?? Number(match[2]));
  return segments;
}
