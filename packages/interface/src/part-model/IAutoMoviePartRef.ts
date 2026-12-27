/** Reference to one named export of a child occurrence in an assembly. */
export interface IAutoMoviePartRef {
  /** Local occurrence key in the enclosing assembly's `uses` map. */
  readonly use: string;

  /** Public export name on the referenced occurrence. */
  readonly name: string;

  /** Explicit copy key addressing one element of a repeated use; omit for a single use. */
  readonly key?: string;
}
