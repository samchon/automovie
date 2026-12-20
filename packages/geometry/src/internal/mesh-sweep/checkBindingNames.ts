/**
 * Refuse a binding record that names something its network lacks.
 */
export function checkBindingNames(
  names: string[],
  record: object | undefined,
  what: string,
): void {
  for (const name of Object.keys(record ?? {}))
    if (!names.includes(name))
      throw new Error(`binding names unknown ${what} ${name}`);
}
