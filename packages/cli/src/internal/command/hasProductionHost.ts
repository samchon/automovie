/**
 * Check the optional peer's manifest, independently of its implementation.
 * A malformed export map or a broken host entry must still fail on import.
 */
export function hasProductionHost(
  resolve: (specifier: string) => string,
): boolean {
  try {
    resolve("@automovie/host/package.json");
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "MODULE_NOT_FOUND")
      return false;
    throw error;
  }
}
