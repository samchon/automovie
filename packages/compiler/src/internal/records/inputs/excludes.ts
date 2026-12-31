/**
 * Tell whether two rows never stand together, by what each admits of its variables. They
 * exclude each other where they admit no common value of one variable. A row that says
 * nothing of a variable admits all of its values.
 */
export function excludes(
  left: ReadonlyMap<string, ReadonlySet<unknown>>,
  right: ReadonlyMap<string, ReadonlySet<unknown>>,
): boolean {
  for (const [variable, values] of left) {
    const others: ReadonlySet<unknown> | undefined = right.get(variable);
    if (!others) continue;
    let common: boolean = false;
    for (const value of values)
      if (others.has(value)) {
        common = true;
        break;
      }
    if (!common) return true;
  }
  return false;
}
