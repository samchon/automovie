import type { IHostOption } from "../command/IHostOption";
import type { IPageHostOptions } from "./IPageHostOptions";

/**
 * Take a page host's own options out of the command-line map and leave the
 * rest for the capture request reader.
 *
 * A host option never reaches the request. A switch arrives as empty text and
 * is refused with any other. A blank value of another option is refused.
 */
export function splitPageHostOptions(
  values: ReadonlyMap<string, string>,
  options: readonly IHostOption[],
  host: "Capture" | "Inspect" | "Render",
): IPageHostOptions {
  const request: Map<string, string> = new Map(values);
  const taken: Map<string, string> = new Map();
  for (const option of options) {
    const value: string | undefined = request.get(option.name);
    request.delete(option.name);
    if (value === undefined) continue;
    if (option.value === null && value !== "")
      throw new Error(
        `${host} --${option.name} is a switch and takes no value`,
      );
    if (option.value !== null && value.trim() === "")
      throw new Error(`${host} option --${option.name} needs a value`);
    taken.set(option.name, value);
  }
  return { taken, request };
}
