type Cell = readonly [number, number, number, number];

interface IUnit {
  readonly loop: readonly number[];
  readonly faces: number[];
  readonly diagonal?: number;
}

interface IDisk {
  readonly faces: number[];
  readonly indices: number[];
  readonly edges: number[];
  readonly opposite?: number;
}

/**
 * A returning meridian can turn both diagonals of a cell. Open its
 * common edge with an adjacent cell and tile the entire disk. Only
 * the interior edges may change. A registered rail or a change of
 * resolution terminates the disk. The unaltered perimeter preserves
 * every material address, including either side of a nearby opening.
 */
export function planHumanJoinDisks(
  guide: Uint32Array,
  cells: ReadonlyMap<number, Cell>,
  stripFaces: ReadonlySet<number>,
  turned: ReadonlySet<number>,
  reserved: ReadonlyMap<number, {
    readonly indices: readonly number[];
    readonly faces?: readonly number[];
    readonly edges: readonly number[];
  }>,
  joined: Uint8Array,
  eligible: (v: number) => boolean,
  outward: (a: number, b: number, c: number) => boolean,
  occupied: () => ReadonlySet<number>,
  admitted: (edge: number) => boolean,
  squared: (a: number, b: number) => number,
  rails?: ReadonlyMap<number, string>,
  partners?: Int32Array,
): IDisk[] {
  const size: number = joined.length;
  const key = (a: number, b: number): number => Math.min(a, b) * size + Math.max(a, b);
  const busy: Set<number> = new Set(stripFaces);
  const claimed: Set<number> = new Set();
  for (const [face, edit] of reserved) {
    if (edit.faces) for (const id of edit.faces) busy.add(id);
    else for (let i = 0; i < edit.indices.length; i += 3) busy.add(face + i / 3);
    for (const edge of edit.edges) claimed.add(edge);
  }
  // Only a turned tile and a neighbour across one of its non-rail
  // edges can change. Request those edges and their reflected copies
  // before indexing any neighbours.
  const across: Map<number, IUnit> = new Map();
  const wanted: Set<number> = new Set();
  const affected: IUnit[] = [];
  const unitAt = (face: number): IUnit | undefined => {
    if (busy.has(face)) return undefined;
    const cell: Cell | undefined = cells.get(face);
    const at: number = face * 3;
    const loop: readonly number[] = cell ?? [guide[at]!, guide[at + 1]!, guide[at + 2]!];
    if (!loop.some((v) => joined[v]) || !loop.every(eligible)) return undefined;
    if (!cell) return { loop, faces: [face] };
    const first: Uint32Array = guide.subarray(at, at + 3);
    const diagonal: number = first.includes(cell[0]) && first.includes(cell[2])
      ? key(cell[0], cell[2]) : key(cell[1], cell[3]);
    if (rails?.has(diagonal)) return undefined;
    return { loop, faces: [face, face + 1], diagonal };
  };
  for (const face of turned) {
    const unit: IUnit | undefined = unitAt(face);
    if (!unit) continue;
    affected.push(unit);
    const { loop } = unit;
    for (let j: number = 0; j < loop.length; ++j) {
      const a: number = loop[j]!, b: number = loop[(j + 1) % loop.length]!;
      if (rails?.has(key(a, b))) continue;
      wanted.add(key(a, b));
      if (partners) wanted.add(key(partners[a]!, partners[b]!));
    }
  }
  if (!wanted.size) return [];
  for (let at: number = 0; at < guide.length; at += 3) {
    const face: number = at / 3;
    const cell: Cell | undefined = cells.get(face);
    const length: number = cell ? 4 : 3;
    let unit: IUnit | undefined;
    for (let j: number = 0; j < length; ++j) {
      const k: number = (j + 1) % length;
      const a: number = cell ? cell[j]! : guide[at + j]!;
      const b: number = cell ? cell[k]! : guide[at + k]!;
      if (!wanted.has(key(a, b))) continue;
      unit ??= unitAt(face);
      if (!unit) break;
      across.set(a * size + b, unit);
    }
    if (cell) at += 3;
  }
  const disks: IDisk[] = [];
  const free = (unit: IUnit): boolean => unit.faces.every((face) => !busy.has(face));
  const arc = (ring: readonly number[], from: number): number[] => {
    const i = ring.indexOf(from);
    return [...ring.slice(i), ...ring.slice(0, i)];
  };
  const added = (indices: readonly number[]): number[] => {
    const edges = new Set<number>();
    for (let j = 0; j < indices.length; ++j) {
      const edge = key(indices[j]!, indices[j % 3 === 2 ? j - 2 : j + 1]!);
      if (!occupied().has(edge)) edges.add(edge);
    }
    return Array.from(edges);
  };
  const tile = (
    ring: number[], local: ReadonlySet<number>, reflected?: ReadonlySet<number>,
  ): number[] | undefined => {
    const n = ring.length;
    const cost = new Float64Array(n * n).fill(Infinity);
    const split = new Int32Array(n * n);
    for (let i = 0; i + 1 < n; ++i) cost[i * n + i + 1] = 0;
    for (let span = 2; span < n; ++span) for (let i = 0; i + span < n; ++i) {
      const j = i + span, a = ring[i]!, b = ring[j]!;
      const edge = key(a, b);
      const interior = span !== n - 1;
      const fresh: boolean = interior && !local.has(edge);
      if (fresh && (claimed.has(edge) || occupied().has(edge))) continue;
      const twin = interior && partners ? key(partners[a]!, partners[b]!) : undefined;
      const newTwin = twin !== undefined && !reflected?.has(twin);
      if (newTwin && (claimed.has(twin) || occupied().has(twin))) continue;
      for (let k = i + 1; k < j; ++k) {
        const score = cost[i * n + k]! + cost[k * n + j]! + (interior ? squared(a, b) : 0);
        if (score >= cost[i * n + j]! || !outward(a, ring[k]!, b)) continue;
        if (partners && !outward(partners[a]!, partners[b]!, partners[ring[k]!]!)) continue;
        if ((fresh && !admitted(edge)) || (newTwin && !admitted(twin))) break;
        cost[i * n + j] = score;
        split[i * n + j] = k;
      }
    }
    if (cost[n - 1] === Infinity) return undefined;
    const indices: number[] = [];
    const emit = (i: number, j: number): void => {
      if (j <= i + 1) return;
      const k = split[i * n + j]!;
      indices.push(ring[i]!, ring[k]!, ring[j]!);
      emit(i, k);
      emit(k, j);
    };
    emit(0, n - 1);
    return indices;
  };
  // Try the smallest disk first. A fork may need several of the
  // incident panels to turn together. The support stops after one
  // neighbour per side, so even a quad has only fifteen possible disks.
  const patch = (unit: IUnit, mask: number): {
    ring: number[]; faces: number[]; interior: Set<number>;
  } | undefined => {
    const ring: number[] = [];
    const faces: number[] = unit.faces.slice();
    const interior: Set<number> = new Set();
    if (unit.diagonal !== undefined) interior.add(unit.diagonal);
    for (let i: number = 0; i < unit.loop.length; ++i) {
      const a: number = unit.loop[i]!, b: number = unit.loop[(i + 1) % unit.loop.length]!;
      ring.push(a);
      if ((mask & (1 << i)) === 0) continue;
      const other: IUnit | undefined = across.get(b * size + a);
      if (!other || rails?.has(key(a, b)) || !free(other) || faces.includes(other.faces[0]!)) return undefined;
      faces.push(...other.faces);
      interior.add(key(a, b));
      if (other.diagonal !== undefined) interior.add(other.diagonal);
      ring.push(...arc(other.loop, a).slice(1, -1));
    }
    // A second shared side or a pinched perimeter would remove a site.
    if (faces.length + 2 !== ring.length || new Set(ring).size !== ring.length) return undefined;
    return { ring, faces, interior };
  };
  const reflectedPatch = (unit: IUnit, mask: number, mirror: Int32Array): ReturnType<typeof patch> => {
    const { loop } = unit;
    let twin: IUnit | undefined;
    let other: number = 0;
    for (let i: number = 0; i < loop.length; ++i) {
      if ((mask & (1 << i)) === 0) continue;
      const a: number = mirror[loop[i]!]!, b: number = mirror[loop[(i + 1) % loop.length]!]!;
      const found: IUnit | undefined = across.get(b * size + a);
      if (!found || (twin && found !== twin) || !free(found)) return undefined;
      twin = found;
      other |= 1 << found.loop.indexOf(b);
    }
    return twin && patch(twin, other);
  };
  for (const unit of affected) {
    if (!free(unit)) continue;
    const end: number = 1 << unit.loop.length;
    const masks: number[] = [];
    const sizes: Uint8Array = new Uint8Array(end);
    for (let mask: number = 1; mask < end; ++mask) {
      sizes[mask] = sizes[mask & (mask - 1)]! + 1;
      masks.push(mask);
    }
    masks.sort((a, b) => sizes[a]! - sizes[b]! || a - b);
    for (const mask of masks) {
      const local = patch(unit, mask);
      if (!local) continue;
      const { ring, faces, interior } = local;
      const other = partners && reflectedPatch(unit, mask, partners);
      if (partners) {
        if (!other || other.ring.length !== ring.length) continue;
        const reflected: number[] = arc(other.ring, partners[ring[0]!]!);
        if (!reflected.every((v, k) => v === partners[ring[(ring.length - k) % ring.length]!])) continue;
      }
      const indices: number[] | undefined = tile(ring, interior, other?.interior);
      if (!indices) continue;
      const edges: number[] = added(indices);
      let twin: IDisk | undefined;
      if (partners && other) {
        const mapped: number[] = [];
        for (let k: number = 0; k < indices.length; k += 3)
          mapped.push(partners[indices[k]!]!, partners[indices[k + 2]!]!, partners[indices[k + 1]!]!);
        const extra: number[] = added(mapped);
        let valid: boolean = true;
        const shared: boolean = other.faces.some((id) => faces.includes(id));
        if (shared && !other.faces.every((id) => faces.includes(id))) continue;
        if (!shared && extra.some((edge) => edges.includes(edge))) continue;
        for (let k: number = 0; k < mapped.length; k += 3) {
          const a: number = mapped[k]!, b: number = mapped[k + 1]!, c: number = mapped[k + 2]!;
          if (shared && !indices.some((v, j) => {
            const start: number = j - j % 3;
            return v === a && indices[start + (j + 1) % 3] === b && indices[start + (j + 2) % 3] === c;
          })) valid = false;
        }
        if (!valid) continue;
        if (!shared) twin = { faces: other.faces, indices: mapped, edges: extra, opposite: faces[0]! };
      }
      disks.push({ faces, indices, edges, ...(twin && { opposite: twin.faces[0]! }) });
      for (const face of faces) busy.add(face);
      for (const edge of edges) claimed.add(edge);
      if (twin) {
        disks.push(twin);
        for (const face of twin.faces) busy.add(face);
        for (const edge of twin.edges) claimed.add(edge);
      }
      break;
    }
  }
  return disks;
}
