/** The fields of this package's `package.json` it reads at run time. */
export interface ICliManifest {
  /** The package's version, as `npm` publishes it. */
  readonly version: string;

  /** Each command's executable, relative to the package. */
  readonly bin: Readonly<Record<"automovie", string>>;
}
