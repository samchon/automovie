/** The `kind: "asset"` variant of `IAutoMovieCollisionProxyReference`. */
export interface IAutoMovieCollisionProxyReferenceAsset {
  /** Manifest-owned proxy bytes. */
  kind: "asset";

  /** Exact path of a typed JSON proxy asset in this manifest. */
  asset: string;
}
