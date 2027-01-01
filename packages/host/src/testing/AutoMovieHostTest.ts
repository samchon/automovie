/** Run selected production tests without a terminal. */
export namespace AutoMovieHostTest {
  export interface IOptions {
    select: (names: readonly string[]) => ReadonlySet<string>;
    observe?: (entry: IEntry) => void;
    /** Ends the run after the present case, or stops waiting for it. */
    signal?: AbortSignal;
  }
  export interface IEntry {
    name: string;
    failed: boolean;
    duration: number | null;
  }
  export interface IReport {
    executed: number;
    failures: { name: string; error: unknown }[];
    elapsed: number;
  }
  export async function run(root: string, options: IOptions): Promise<IReport> {
    const { runProductionTests } = await import(
      "../internal/testing/runProductionTests"
    );
    return runProductionTests(root, options);
  }
}
