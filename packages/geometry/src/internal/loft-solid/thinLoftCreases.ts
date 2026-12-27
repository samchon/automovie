/**
 * Thin every crease to one line of vertices.
 *
 * A crease that runs along the side of its cells marks the vertices on both
 * sides. All of them move onto the one line, and a face with every corner on a
 * line has no area and faces either way. A vertex leaves the crease where it
 * belongs to such a face and the rest of the crease around it is one unbroken
 * run, so no crease is cut, and ends and corners of creases stay.
 *
 * @param contour `creased` tells the vertices on a crease and changes in place.
 *   A vertex of `faces` past its length is the reflection of the one as far
 *   from the start of the reflected ones.
 */
export function thinLoftCreases({ faces, creased }: {
  readonly faces: readonly (readonly number[])[];
  readonly creased: boolean[];
}): void {
  const count: number = creased.length;
  const around: Map<number, (readonly number[])[]> = new Map();
  for (const face of faces)
    if (face.some((id) => creased[id % count]))
      for (const id of face)
        if (id < count && creased[id]) {
          const known: (readonly number[])[] | undefined = around.get(id);
          if (known) known.push(face);
          else around.set(id, [face]);
        }
  for (let changed: boolean = true; changed;) {
    changed = false;
    for (const [id, beside] of around) {
      if (
        !creased[id] ||
        !beside.some((face) => face.every((v) => creased[v % count]))
      )
        continue;
      // Corners of the crease in the ring around the vertex, less the sides that join two of them.
      let runs: number = 0;
      for (const face of beside) {
        const at: number = face.indexOf(id);
        // Its own reflection continues no crease.
        const ring: boolean[] = Array.from(
          { length: face.length - 1 },
          (_, i): boolean => {
            const v: number = face[(at + 1 + i) % face.length]! % count;
            return v !== id && creased[v]!;
          },
        );
        ring.forEach((sharp, i) => {
          if (!sharp) return;
          // The last corner of a face is the first one of the face beside it.
          if (i + 1 < ring.length) ++runs;
          if (i > 0 && ring[i - 1]) --runs;
        });
      }
      if (runs !== 1) continue;
      creased[id] = false;
      changed = true;
    }
  }
}
