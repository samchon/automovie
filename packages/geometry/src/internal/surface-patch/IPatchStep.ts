/** What one step of `smoothPatch` did. */
export interface IPatchStep {
  /** Greatest distance a vertex moved. */
  moved: number;

  /** Damping under which no triangle turned, in inverse square metres. */
  damping: number;
}
