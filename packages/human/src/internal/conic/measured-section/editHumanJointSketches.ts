import type { HumanJointSketch } from "./HumanJointSketch";

/** Copy complete joint-plane sketches without moving the shared socket or the stations. */
export function editHumanJointSketches<Datum extends string>(
  original: readonly HumanJointSketch<Datum>[],
  input: unknown,
  socket: Datum,
): HumanJointSketch<Datum>[] {
  if (!Array.isArray(input) || !input.length)
    throw new RangeError("Expected a nonempty list of joint sketches.");
  const result = [...original];
  for (const row of input) {
    if (!Array.isArray(row) || row.length !== 10)
      throw new RangeError("Expected four joint contacts and four arc pairs.");
    const [bone, distance] = row;
    const i = original.findIndex(([name, mm]) => name === bone && distance === mm);
    if (i < 0 || bone === socket || result[i] !== original[i])
      throw new RangeError("Expected a distinct station beyond the socket.");
    function contact(value: unknown): HumanJointSketch<Datum>[2] {
      if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite))
        throw new RangeError("Expected a finite pair of joint contact coordinates.");
      return [value[0], value[1]];
    }
    function arc(value: unknown): HumanJointSketch<Datum>[6] {
      if (!Array.isArray(value) || value.length !== 3 ||
          !value.every((x) => Number.isFinite(x) && x > 0 && x < 1))
        throw new RangeError("Expected a median fullness and two rational shoulders.");
      return [value[0], value[1], value[2]];
    }
    result[i] = [
      bone, distance, contact(row[2]), contact(row[3]), contact(row[4]), contact(row[5]),
      arc(row[6]), arc(row[7]), arc(row[8]), arc(row[9]),
    ];
  }
  return result;
}
