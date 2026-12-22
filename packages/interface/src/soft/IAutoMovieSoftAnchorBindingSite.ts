/** The `kind: "site"` variant of `IAutoMovieSoftAnchorBinding`. */
export interface IAutoMovieSoftAnchorBindingSite {
  /** Bind to a named site of a placed prop, such as a ring on a curtain rod. */
  kind: "site";

  /** The placed prop whose model declares the site. */
  prop: string;

  /**
   * The site whose origin holds the particle. It follows the joints of the
   * part that carries it, so a slid ring draws its cloth along.
   */
  site: string;
}
