/** List every text that a declaration states anywhere, each once. Numbers in typed arrays hold none. */
export function textsOf(declared: unknown): ReadonlySet<string> {
  const found: Set<string> = new Set();
  const open: unknown[] = [declared];
  for (
    let value: unknown = open.pop();
    value !== undefined || open.length > 0;
    value = open.pop()
  )
    if (typeof value === "string") found.add(value);
    else if (
      typeof value === "object" &&
      value !== null &&
      !ArrayBuffer.isView(value)
    )
      for (const inner of Object.values(value)) open.push(inner);
  return found;
}
