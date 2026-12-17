import { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";

/**
 * Check consecutive relaxation steps together, splitting uncertain intervals.
 * A vertex's difference from the shared chord is linear within each step,
 * so its maximum distance occurs at a stored endpoint.
 */
export function prepareGarmentSweep(
  indices: readonly number[],
  start: Float64Array,
  thickness: number,
) {
  // Keep at most 256 intervals and one endpoint beyond 4 MiB of positions.
  const limit: number = Math.max(
    1,
    Math.min(256, Math.floor(4 * 1024 * 1024 / start.byteLength)),
  );
  const poses: Float64Array[] = [start.slice()];
  const vertexDeviations: Float64Array = new Float64Array(start.length / 3);
  let count: number = 0;
  let safe: number = 0;
  let batch: number = limit;

  function check(lo: number, hi: number): Contact.Result | undefined {
    const first: Float64Array = poses[lo]!;
    const last: Float64Array = poses[hi]!;
    const width: number = hi - lo;
    vertexDeviations.fill(0);
    let deviation: number = 0;
    for (let k: number = lo + 1; k < hi && deviation <= thickness; ++k) {
      const pose: Float64Array = poses[k]!;
      const t: number = (k - lo) / width;
      for (let i: number = 0; i < first.length; i += 3) {
        let distance: number = 0;
        let scale: number = 1;
        for (let j: number = i; j < i + 3; ++j) {
          const delta: number = pose[j]! -
            (first[j]! +
            t * (last[j]! -
            first[j]!));
          distance += delta * delta;
          scale =
            Math.max(scale, Math.abs(first[j]!), Math.abs(last[j]!), Math.abs(pose[j]!));
        }
        // Include interpolation roundoff in the same units as contact.
        const bound: number = Math.sqrt(distance) +
          128 * Number.EPSILON * scale;
        vertexDeviations[i / 3] = Math.max(vertexDeviations[i / 3]!, bound);
        deviation = Math.max(deviation, bound);
      }
    }
    if (deviation <= thickness) {
      const result: Contact.Result = Contact.check({
        cloth: { start: first, end: last, indices, deviation, vertexDeviations },
        selfClearance: thickness,
        clearance: 0,
        activation: 0,
        timeTolerance: width === 1 ? Number.EPSILON : 1,
        budget: width === 1 ? 53 : 1,
      });
      if (result.success) return undefined;
      if (width === 1) {
        safe = lo;
        return result;
      }
    }
    const mid: number = lo + Math.floor(width / 2);
    return check(lo, mid) ?? check(mid, hi);
  }

  return (
    pose: Float64Array,
    final: boolean,
    rollback: Float64Array,
  ): Contact.Result | undefined => {
    ++count;
    (poses[count] ??= new Float64Array(pose.length)).set(pose);
    if (count < batch && !final) return undefined;
    const failure: Contact.Result | undefined = check(0, count);
    if (failure) {
      // The left-first search has certified every interval before this one.
      // Recheck the first recovery step immediately, then grow the window.
      poses[0]!.set(poses[safe]!);
      rollback.set(poses[0]!);
      batch = 1;
    } else {
      poses[0]!.set(pose);
      batch = Math.min(limit, 2 * batch);
    }
    count = 0;
    return failure;
  };
}
