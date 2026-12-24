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
  channels: number = 2,
): number {
  const frames: number = required.length;

  // Hold, for virtual frames −lookAhead … frames − 1.
  const cap: number = lookAhead + 2;
  const deque: Int32Array = new Int32Array(cap);
  let head: number = 0;
  let size: number = 0;
  for (let index: number = -lookAhead; index < frames + lookAhead; ++index) {
    const x: number = index >= 0 && index < frames ? required[index]! : 1;
    while (size > 0) {
      let tail: number = head + size - 1;
      if (tail >= cap) tail -= cap;
      const tailIdx: number = deque[tail]!;
      const tailVal: number =
        tailIdx >= 0 && tailIdx < frames ? required[tailIdx]! : 1;
      if (tailVal < x) break;
      --size;
    }
    let insert: number = head + size;
    if (insert >= cap) insert -= cap;
    deque[insert] = index;
    ++size;
    const k: number = index - lookAhead;
    if (k < -lookAhead) continue;
    while (deque[head]! < k) {
      if (++head === cap) head = 0;
      --size;
    }
    const frontIdx: number = deque[head]!;
    work[k + lookAhead] =
      frontIdx >= 0 && frontIdx < frames ? required[frontIdx]! : 1;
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
      for (let at: number = frame * channels; at < (frame + 1) * channels; ++at)
        pcm[at] = Math.fround(pcm[at]! * gain);
      smallest = Math.min(smallest, gain);
    }
  }
  return smallest;
}
