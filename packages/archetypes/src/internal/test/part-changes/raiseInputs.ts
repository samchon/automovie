/**
 * The inputs with each of the raised ones alone in place, by its name.
 *
 * @param raised Another value of each input within its range.
 */
export function raiseInputs<Input extends object>(
  input: Input,
  raised: Partial<Input>,
): Readonly<Record<string, Input>> {
  return Object.fromEntries(
    Object.entries(raised).map(([name, value]) => [name, { ...input, [name]: value }]),
  );
}
