/** Blend an angle linearly between the ends, each end read live when given. */
export function prepareStuntFallBlendAngle<Input>(
  from: number,
  to: number,
  fromAngle: ((input: Input) => number) | undefined,
  toAngle: ((input: Input) => number) | undefined,
): (weight: number, input: Input) => number {
  if (fromAngle === undefined && toAngle === undefined) {
    const rise: number = to - from;
    return (weight): number => from + rise * weight;
  }
  const startAt: (input: Input) => number = fromAngle ?? (() => from);
  const endAt: (input: Input) => number = toAngle ?? (() => to);
  return (weight, input): number => {
    const start: number = startAt(input);
    return start + (endAt(input) - start) * weight;
  };
}
