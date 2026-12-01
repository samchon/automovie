/** The `kind: "asset"` variant of `IAutoMovieMeasurementProxyReference`. */
export interface IAutoMovieMeasurementProxyReferenceAsset {
  /** Manifest-owned proxy bytes. */
  kind: "asset";

  /** Exact path of a typed JSON proxy asset in this manifest. */
  asset: string;
}
