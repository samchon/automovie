/**
 * Bind one reader per subject, on its first request, and hand out the same one
 * afterwards.
 *
 * @param bind Binds a subject's reader.
 * @returns The reader of a subject.
 */
export function prepareSubjectReaders<Value>(
  bind: (subject: string) => (t: number) => Value,
): (subject: string) => (t: number) => Value {
  const bound: Map<string, (t: number) => Value> = new Map();
  return (subject: string): ((t: number) => Value) => {
    const known: ((t: number) => Value) | undefined = bound.get(subject);
    if (known !== undefined) return known;
    const reader: (t: number) => Value = bind(subject);
    bound.set(subject, reader);
    return reader;
  };
}
