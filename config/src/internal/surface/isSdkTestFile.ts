/** Whether a file below a source or declaration tree serves only tests. */
export function isSdkTestFile(file: string): boolean {
  return file.startsWith("internal/test/") ||
    /\.test\.(?:d\.)?[cm]?tsx?$/u.test(file);
}
