/** What the bundling plugin offers the run's global setup. */
export interface IBundledTests {
  /** Bundle the test files that no earlier call bundled. */
  bundle(files: readonly string[]): Promise<void>;
}
