/** The rules a workspace adds to the shared ones. */
export interface ICreateLintConfigOptions {
  /** Require documentation in the source tree beside the lint config. */
  documented?: boolean;

  /** Refuse the host's power operations, whose results differ between machines. */
  deterministicPow?: boolean;
}
