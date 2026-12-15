/** Host options and the remaining production request. */
export interface IPageHostOptions {
  taken: ReadonlyMap<string, string>;
  request: Map<string, string>;
}
