import type { IHostMode } from "./IHostMode";
import type { IHostOption } from "./IHostOption";

/**
 * Refuse the first given name that a mode does not read.
 *
 * A command's own option states its modes in its record. Any other name is a
 * request key, which the mode lists.
 *
 * @throws For a name the mode would leave unread.
 */
export function assertHostMode(
  host: string,
  mode: IHostMode,
  options: readonly IHostOption[],
  given: Iterable<string>,
): void {
  for (const name of given) {
    const option: IHostOption | undefined = options.find(
      (candidate: IHostOption): boolean => candidate.name === name,
    );
    const read: boolean =
      option === undefined
        ? mode.request === null || mode.request.includes(name)
        : option.modes === undefined ||
          option.modes.some(
            (reader: IHostMode): boolean => reader.name === mode.name,
          );
    if (!read) throw new Error(`${host} ${mode.name} takes no --${name}`);
  }
}
