import type { IHostOption } from "./IHostOption";

/** Take an option's given value, or the default its record declares. */
export function readHostOption(
  given: string | undefined,
  options: readonly IHostOption[],
  name: string,
): string {
  const value: string | undefined =
    given ??
    options.find((option: IHostOption): boolean => option.name === name)
      ?.default;
  if (value === undefined) throw new Error(`Option --${name} needs a value.`);
  return value;
}
