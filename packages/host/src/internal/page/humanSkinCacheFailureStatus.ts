export function humanSkinCacheFailureStatus(
  method: string | undefined,
  error: unknown,
): number {
  const code: string | undefined = (error as NodeJS.ErrnoException)?.code;
  if (method === "GET" && code === "ENOENT") return 204;
  if (method === "PUT" && code === "INVALID_SKIN_ARCHIVE") return 400;
  return 500;
}
