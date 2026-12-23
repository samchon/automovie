/**
 * Whether a file belongs to what a package runs: its source and emitted trees
 * without unit tests and internal test fixtures.
 *
 * @param file The path with forward slashes.
 */
export function isPackageRuntimeFile(file: string): boolean {
  return (
    !/\.test\.[cm]?[jt]sx?$/u.test(file) &&
    !/(?:^|\/)(?:src|lib)\/internal\/test\//u.test(file)
  );
}
