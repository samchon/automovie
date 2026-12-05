/**
 * Take a page host's own options out of the command-line map and leave the
 * rest for the capture request reader.
 *
 * Each listed option is removed from the request even when absent, so a host
 * option never reaches the request. A blank value is refused with the host's
 * name, the diagnostic every page host gave before this was shared. Defaults
 * and the meaning of each value stay with the host.
 */
export function splitPageHostOptions(
  values: ReadonlyMap<string, string>,
  options: readonly string[],
  host: "Capture" | "Inspect" | "Render",
): IPageHostOptions {
  const request: Map<string, string> = new Map(values);
  const taken: Map<string, string> = new Map();
  for (const key of options) {
    const value: string | undefined = request.get(key);
    request.delete(key);
    if (value === undefined) continue;
    if (value.trim() === "")
      throw new Error(`${host} option --${key} needs a value`);
    taken.set(key, value);
  }
  return { taken, request };
}

interface IPageHostOptions {
  taken: ReadonlyMap<string, string>;
  request: Map<string, string>;
}
