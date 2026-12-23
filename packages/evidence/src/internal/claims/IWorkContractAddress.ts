/**
 * One work document address with its forward-slash spelling.
 */
export interface IWorkContractAddress {
  /**
   * The supplied path with backslashes replaced by forward slashes.
   */
  path: string;

  /**
   * The recognized production-owned work contract family under
   * `docs/contracts/work` of an exact address, otherwise undefined.
   */
  family:
    | "principles"
    | "naturalness"
    | "obligations"
    | "discovery"
    | "targets"
    | undefined;
}
