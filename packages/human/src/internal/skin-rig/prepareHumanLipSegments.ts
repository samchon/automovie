/**
 * Walk the segments that contain a lateral station, in polyline order.
 *
 * @param stations Lateral coordinates in metres, first end no higher
 *   than the last. Equal stations still describe a whole segment.
 * @returns Fold bounds and a reader for ascending queries. Entries give the second
 *   endpoint's index and are valid until the next call.
 */
export function prepareHumanLipSegments(
  stations: readonly number[],
) {
  const active: number[] = [];
  let next = 1;
  let ordered = true;
  let lowFold = Infinity;
  let highFold = -Infinity;
  for (let i = 1; i < stations.length; ++i) {
    const a = stations[i - 1]!;
    const b = stations[i]!;
    if (a < b) continue;
    if (a > b) ordered = false;
    lowFold = Math.min(lowFold, b);
    highFold = Math.max(highFold, a);
  }
  function restart(): void {
    active.length = 0;
    next = ordered ? 1 : 0;
  }
  if (ordered) {
    const at = (z: number): readonly number[] => {
      while (next < stations.length && stations[next]! < z) ++next;
      active.length = 0;
      for (let k = next; k < stations.length && stations[k - 1]! <= z; ++k)
        active.push(k);
      return active;
    };
    return { lowFold, highFold, restart, at };
  }

  // Only a folded edge needs an index. Sort by the entering endpoint
  // once, then keep the small set of live segments in their tie order.
  const entries = Array.from({ length: stations.length - 1 }, (_, i) => ({
    k: i + 1,
    start: Math.min(stations[i]!, stations[i + 1]!),
  })).sort((a, b) => a.start - b.start);
  next = 0;
  const at = (z: number): readonly number[] => {
    let count = 0;
    for (const k of active)
      if (Math.max(stations[k - 1]!, stations[k]!) >= z) active[count++] = k;
    active.length = count;
    while (next < entries.length && entries[next]!.start <= z) {
      const { k } = entries[next++]!;
      if (Math.max(stations[k - 1]!, stations[k]!) < z) continue;
      let slot = active.length;
      while (slot && active[slot - 1]! > k) {
        active[slot] = active[slot - 1]!;
        --slot;
      }
      active[slot] = k;
    }
    return active;
  };
  return { lowFold, highFold, restart, at };
}
