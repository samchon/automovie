/** Unwind in the caller's order. Keep the original failure even when a close also fails. */
export async function closeAfterCaptureFailure(
  cause: unknown,
  ...resources: readonly { close(): Promise<unknown> }[]
): Promise<never> {
  const failures: unknown[] = [cause];
  for (const resource of resources)
    try {
      await resource.close();
    } catch (error) {
      failures.push(error);
    }
  if (failures.length === 1) throw cause;
  throw new AggregateError(failures, "Capture and cleanup failed.", { cause });
}
