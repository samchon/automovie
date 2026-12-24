/** Pack vertex indices as `Uint32Array`. An array that is one already stays itself. */
export function packVertexIndices(field: ArrayLike<number>): Uint32Array {
  if (field instanceof Uint32Array) return field;
  const len: number = field.length;
  const copy: Uint32Array = new Uint32Array(len);
  for (let i: number = 0; i < len; ++i) {
    const v: number = field[i]!;
    if ((v >>> 0) !== v)
      throw new Error("Skin vertex index exceeds the compact range");
    copy[i] = v;
  }
  return copy;
}
