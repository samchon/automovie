/**
 * Number exact ordered rows for one prepared staging. The bucket narrows
 * the search only. Compare every slot with an owned copy before reuse.
 */
export function orderRowIdentity(): (row: Int32Array | readonly number[]) => number {
  const buckets = new Map<number, { readonly row: Int32Array | readonly number[]; readonly id: number }[]>();
  let next: number = 0;
  return (row): number => {
    let bucket: number = row.length;
    for (let i: number = 0; i < row.length; ++i) bucket = (Math.imul(bucket, 31) + row[i]!) | 0;
    let entries = buckets.get(bucket);
    if (entries) {
      for (const entry of entries) {
        if (entry.row.length !== row.length) continue;
        let at: number = 0;
        while (at < row.length && entry.row[at] === row[at]) ++at;
        if (at === row.length) return entry.id;
      }
    } else buckets.set(bucket, (entries = []));
    const id: number = next++;
    entries.push({ row: row instanceof Int32Array ? new Int32Array(row) : row.slice(), id });
    return id;
  };
}
