/**
 * Share a private interpolation across adaptive passes of one footfall or
 * the two legs of one root fit. Release the samples with that preparation.
 * Keep clocks and material readers outside this reader. The active fit
 * supplies a finite set of probes, including repeated and reversed times.
 */
export function prepareFootworkSamples<Value extends object>(
  read: (time: number) => Value,
): (time: number) => Value {
  const samples: Map<number | "-0", Value> = new Map();
  return (time: number): Value => {
    // Map's numeric keys conflate the two zeros, but interpolation can retain
    // their sign. No other finite IEEE 754 values need a separate key.
    const key: number | "-0" = Object.is(time, -0) ? "-0" : time;
    const found: Value | undefined = samples.get(key);
    if (found !== undefined) return found;
    const value: Value = read(time);
    samples.set(key, value);
    return value;
  };
}
