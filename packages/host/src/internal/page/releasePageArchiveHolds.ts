/** Finish every last-use update before removing this server's record. */
export async function releasePageArchiveHolds(
  held: Map<string, Promise<void>>,
  touch: (file: string) => Promise<void>,
  remove: () => Promise<void>,
): Promise<void> {
  await Promise.allSettled(held.values());
  const errors: unknown[] = [];
  for (const file of held.keys()) {
    try {
      await touch(file);
    } catch (error) {
      errors.push(error);
    }
  }
  held.clear();
  try {
    await remove();
  } catch (error) {
    errors.push(error);
  }
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1)
    throw new AggregateError(errors, "Failed to release archive holds");
}
