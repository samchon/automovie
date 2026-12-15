
/** Resolved dependencies for the production motion take. */
export interface IMotionTakeGraph {
  files: { path: string; sha256: string }[];
  packages: { name: string; issuer: string }[];
  imports: ReadonlyMap<string, ReadonlyMap<string, string>>;
}
