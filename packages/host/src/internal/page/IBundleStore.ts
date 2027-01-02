/** What the installed SDK bundled, such as the programs that make archives. */
export interface IBundleStore<Bundle> {
  /**
   * Take the bundles of a revision for one request, for as long as the request runs.
   *
   * @param sdk The revision that the request read.
   * @param replace Whether nothing that was bundled before may answer the request.
   * @returns Gives the bundle of a key, and builds it when the revision has none.
   *   A supplied `verify` checks a warm bundle against its recorded inputs and
   *   options; a failed verification builds it again.
   */
  open(
    sdk: string,
    replace: boolean,
  ): (
    key: string,
    build: () => Promise<Bundle>,
    verify?: (bundle: Bundle) => boolean | Promise<boolean>,
  ) => Promise<Bundle>;

  /** Let go of what no running request holds. */
  close(): void;
}
