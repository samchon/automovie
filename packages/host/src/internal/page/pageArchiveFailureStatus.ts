/** The status that answers a failed read or write of an archive. */
export function pageArchiveFailureStatus(
  method: string | undefined,
  error: unknown,
): number {
  const code: string | undefined = (error as NodeJS.ErrnoException)?.code;
  if (method === "GET" && code === "ENOENT") return 204;
  if (method === "PUT" && code === "INVALID_ARCHIVE") return 400;
  return 500;
}
