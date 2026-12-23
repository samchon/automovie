/** Whether an action throws an Error whose message holds every fragment. */
export function isErrorThrown(
  task: () => unknown,
  messageIncludes: string | readonly string[],
): boolean {
  const fragments: readonly string[] =
    typeof messageIncludes === "string" ? [messageIncludes] : messageIncludes;
  try {
    task();
    return false;
  } catch (error) {
    return (
      error instanceof Error &&
      fragments.every((fragment: string): boolean =>
        error.message.includes(fragment),
      )
    );
  }
}
