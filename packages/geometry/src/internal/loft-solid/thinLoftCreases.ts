/**
 * Thin every crease to one line of vertices.
 *
 * A crease that runs along the side of its cells marks the vertices on both
 * sides. All of them move onto the one line, and a face with every corner on a
 * line has no area and faces either way. A vertex leaves the crease where it
 * belongs to such a face and the rest of the crease around it is one unbroken
 * run, so no crease is cut, and ends and corners of creases stay. A face between
 * different creases, as beside a corner of three skins, has an area and stays.
 *
 * @param contour `creased` tells the vertices on a crease and changes in place.
 *   A vertex of `faces` past its length is the reflection of the one as far
 *   from the start of the reflected ones. `corners` are the vertices that stand
 *   where creases meet, which all stay. `skinsOf` tells the skins that cross at a
 *   vertex, each by the numbers of its parts, and fewer than two where one skin
 *   alone turns there.
 */
export function thinLoftCreases({ faces, creased, corners, skinsOf }: {
  readonly faces: readonly (readonly number[])[];
  readonly creased: boolean[];
  readonly corners: ReadonlySet<number>;
  readonly skinsOf: (id: number) => readonly (readonly number[])[];
}): void {
  const count: number = creased.length;
  // Cache each creased vertex's skin list on first use so repeated face checks never rebuild it.
  const skinCache: Map<number, readonly (readonly number[])[]> = new Map();
  const skinsFor = (id: number): readonly (readonly number[])[] => {
    let cached = skinCache.get(id);
    if (cached === undefined) {
      cached = skinsOf(id);
      skinCache.set(id, cached);
    }
    return cached;
  };
  /** Whether all corners of a face stand on one crease, which two skins make together. */
  const lies = (face: readonly number[]): boolean => {
    for (let i: number = 0; i < face.length; ++i)
      if (!creased[face[i]! % count]) return false;
    const first = skinsFor(face[0]! % count);
    if (first.length < 2) return true;
    const allSkins: (readonly (readonly number[])[])[] = [first];
    for (let i: number = 1; i < face.length; ++i) {
      const s = skinsFor(face[i]! % count);
      if (s.length < 2) return true;
      allSkins.push(s);
    }
    let shared: number = 0;
    for (let s: number = 0; s < first.length; ++s) {
      const skin = first[s]!;
      let inAll: boolean = true;
      for (let i: number = 1; i < allSkins.length; ++i) {
        const others = allSkins[i]!;
        let found: boolean = false;
        for (let j: number = 0; j < others.length && !found; ++j) {
          const other = others[j]!;
          for (let k: number = 0; k < other.length; ++k) {
            if (skin.includes(other[k]!)) {
              found = true;
              break;
            }
          }
        }
        if (!found) {
          inAll = false;
          break;
        }
      }
      if (inAll && ++shared > 1) return true;
    }
    return false;
  };
  const around: Map<number, (readonly number[])[]> = new Map();
  for (let f: number = 0; f < faces.length; ++f) {
    const face = faces[f]!;
    let anyCreased: boolean = false;
    for (let i: number = 0; i < face.length; ++i) {
      if (creased[face[i]! % count]) {
        anyCreased = true;
        break;
      }
    }
    if (!anyCreased) continue;
    for (let i: number = 0; i < face.length; ++i) {
      const id: number = face[i]!;
      if (id < count && creased[id]) {
        const known: (readonly number[])[] | undefined = around.get(id);
        if (known) known.push(face);
        else around.set(id, [face]);
      }
    }
  }
  // Only re-evaluate creased vertices whose incident faces lost a creased corner since the last check,
  // preserving exact map-insertion iteration order across passes.
  const dirty: Uint8Array = new Uint8Array(count);
  for (const id of around.keys()) dirty[id] = 1;
  for (let changed: boolean = true; changed;) {
    changed = false;
    for (const [id, beside] of around) {
      if (dirty[id] === 0) continue;
      dirty[id] = 0;
      if (
        !creased[id] ||
        corners.has(id) ||
        !beside.some(lies)
      )
        continue;
      // Corners of the crease in the ring around the vertex, less the sides that join two of them.
      let runs: number = 0;
      for (let b: number = 0; b < beside.length; ++b) {
        const face = beside[b]!;
        const len: number = face.length;
        const at: number = face.indexOf(id);
        // Its own reflection continues no crease.
        let prevSharp: boolean = false;
        for (let i: number = 0; i < len - 1; ++i) {
          const v: number = face[(at + 1 + i) % len]! % count;
          const sharp: boolean = v !== id && creased[v]!;
          if (sharp) {
            // The last corner of a face is the first one of the face beside it.
            if (i + 1 < len - 1) ++runs;
            if (i > 0 && prevSharp) --runs;
          }
          prevSharp = sharp;
        }
      }
      if (runs !== 1) continue;
      creased[id] = false;
      changed = true;
      for (let b: number = 0; b < beside.length; ++b) {
        const face = beside[b]!;
        for (let i: number = 0; i < face.length; ++i) {
          const nb: number = face[i]! % count;
          if (creased[nb]) dirty[nb] = 1;
        }
      }
    }
  }
}
