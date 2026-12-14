/**
 * Turn per-frame required gains into the applied gain and multiply the master
 * by it; return the smallest gain applied.
 *
 * `work[k + lookAhead]` holds the gain for virtual frame `k` from `−lookAhead`
 * to `frames − 1`, frames outside the master requiring 1. Hold: the minimum
 * required gain over frames `k` to `k + lookAhead`, a sliding minimum with a
 * monotone deque in linear time. Release: the held gain may rise toward 1 by
 * the factor `release` per frame, and never above the hold. Attack: frame `m`
 * gets the mean of the released gains of frames `m − lookAhead` to `m`. Every
 * term of that mean is at most the required gain of frame `m`, because `m` lies
 * inside each term's hold window.
 */
export function applyTruePeakGain(
  pcm: Float32Array,
  required: Float32Array,
  work: Float32Array,
  lookAhead: number,
  release: number,
): number {
  const frames: number = required.length;
  function value(index: number): number {
    return index >= 0 && index < frames ? required[index]! : 1;
  }

  // Hold, for virtual frames −lookAhead … frames − 1.
  const deque: Int32Array = new Int32Array(lookAhead + 2);
  let head: number = 0;
  let size: number = 0;
  for (let index: number = -lookAhead; index < frames + lookAhead; ++index) {
    const x: number = value(index);
    while (size > 0 && value(deque[(head + size - 1) % deque.length]!) >= x)
      --size;
    deque[(head + size) % deque.length] = index;
    ++size;
    const k: number = index - lookAhead;
    if (k < -lookAhead) continue;
    while (deque[head]! < k) {
      head = (head + 1) % deque.length;
      --size;
    }
    work[k + lookAhead] = value(deque[head]!);
  }

  // Release.
  let released: number = 1;
  for (let index: number = 0; index < work.length; ++index) {
    released = Math.min(work[index]!, released + (1 - released) * release);
    work[index] = released;
  }

  // Attack, and the gain applied.
  let sum: number = 0;
  for (let index: number = 0; index < lookAhead; ++index) sum += work[index]!;
  let smallest: number = 1;
  for (let frame: number = 0; frame < frames; ++frame) {
    sum += work[frame + lookAhead]!;
    const gain: number = sum / (lookAhead + 1);
    sum -= work[frame]!;
    if (gain < 1) {
      pcm[frame * 2] = Math.fround(pcm[frame * 2]! * gain);
      pcm[frame * 2 + 1] = Math.fround(pcm[frame * 2 + 1]! * gain);
      smallest = Math.min(smallest, gain);
    }
  }
  return smallest;
}
