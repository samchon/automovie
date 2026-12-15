/** Tet corner IDs in traversal order for each four-bit sign pattern. */
export const METABALL_SECTIONS: { inside: number[]; outside: number[] }[] = Array.from(
  { length: 16 },
  (_: unknown, mask: number): { inside: number[]; outside: number[] } => {
    const inside: number[] = [];
    const outside: number[] = [];
    for (let k: number = 0; k < 4; ++k)
      (mask & (1 << k) ? inside : outside).push(k);
    return { inside, outside };
  },
);
