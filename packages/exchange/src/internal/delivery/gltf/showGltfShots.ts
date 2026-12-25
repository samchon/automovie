/**
 * The frames in which one file shows each shot, of which it can show one at a time.
 *
 * Where two shots overlap, the later one takes over in the middle, where it gets the
 * larger weight in an even blend. A shot that ends inside the one before it has no
 * frame of its own and gets null.
 *
 * @param shots Frame intervals in the order of their starts.
 */
export function showGltfShots(
  shots: readonly Readonly<Record<"start" | "end", number>>[],
): (readonly [first: number, end: number] | null)[] {
  const shown: ([number, number] | null)[] = [];
  let front: { end: number; span: [number, number] } | undefined;
  for (const { start, end } of shots) {
    if (front && end <= front.end) {
      shown.push(null);
      continue;
    }
    let first: number = start;
    if (front && start < front.end) {
      first = Math.ceil((start + front.end) / 2);
      front.span[1] = first;
    }
    front = { end, span: [first, end] };
    shown.push(front.span);
  }
  return shown;
}
