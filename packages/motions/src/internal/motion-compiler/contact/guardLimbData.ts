/** Verify every reachable data field, including signed zero and replaced aliases. */
export function guardLimbData(root: object): (() => boolean) | undefined {
  interface IRecord {
    readonly source: object;
    readonly prototype: unknown;
    readonly fields: string[];
    readonly values: unknown[];
  }
  const records: IRecord[] = [];
  const sources: Set<object> = new Set([root]);
  for (const source of sources) {
    const prototype: unknown = Object.getPrototypeOf(source);
    if (
      prototype !== Object.prototype &&
      prototype !== Array.prototype &&
      prototype !== null
    )
      return undefined;
    const fields: string[] = Object.getOwnPropertyNames(source);
    const values: unknown[] = [];
    for (const field of fields) {
      const entry: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
        source,
        field,
      );
      if (entry === undefined || !("value" in entry)) return undefined;
      const value: unknown = entry.value;
      if (typeof value === "function") return undefined;
      if (value !== null && typeof value === "object") sources.add(value);
      values.push(value);
    }
    records.push({ source, prototype, fields, values });
  }
  return (): boolean => {
    for (const { source, prototype, fields, values } of records) {
      if (Object.getPrototypeOf(source) !== prototype ||
          Object.getOwnPropertyNames(source).length !== fields.length)
        return false;
      for (let i: number = 0; i < fields.length; ++i) {
        const entry: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
          source,
          fields[i]!,
        );
        if (
          entry === undefined ||
          !("value" in
          entry) ||
          !Object.is(entry.value, values[i])
        )
          return false;
      }
    }
    return true;
  };
}
