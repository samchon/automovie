/**
 * Refuse the first request key a render does not use. A render draws a
 * subject's whole clock through its own camera, so only `--subject` and
 * `--passes` apply.
 */
export function assertRenderRequestKeys(keys: Iterable<string>): void {
  for (const key of keys)
    if (key !== "subject" && key !== "passes")
      throw new Error(
        `Render draws a subject's whole clock through its own camera; the request key --${key} does not apply, only --subject and --passes`,
      );
}
