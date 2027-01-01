/** The verified state of the files and folders that one bundle was made from. */
export interface IBundleState {
  readonly states: Readonly<Record<string, string | null>>;
  readonly folders: Readonly<Record<string, string>>;
}
