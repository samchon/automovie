/** The bundled child scripts of the installed SDK. */
export interface IBundleStore {
  /**
   * Take the scripts of a revision for one request, for as long as the request runs.
   *
   * @param sdk The revision that the request read.
   * @param replace Whether nothing that was bundled before may answer the request.
   * @returns Gives the script of a key, and builds it when the revision has none.
   */
  open(
    sdk: string,
    replace: boolean,
  ): (key: string, build: () => Promise<string>) => Promise<string>;

  /** Let go of what no running request holds. */
  close(): void;
}
