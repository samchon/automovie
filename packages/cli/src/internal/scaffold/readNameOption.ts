/**
 * Read the untrimmed token following `--name`.
 *
 * @throws If the token is missing, blank, or starts with `-`.
 */
export function readNameOption(value: string | undefined): string {
  if (value === undefined || value.startsWith("-") || value.trim() === "")
    throw new Error("--name needs one non-blank package name.");
  return value;
}
