/** The way from a link to the world. */
export interface ILinkWalk {
  /** Numbers of the unknowns that move the link, as `numberUnknowns` counts them. */
  readonly unknowns: ReadonlySet<number>;

  /** Numbers of the bodies through which it leads. */
  readonly bodies: ReadonlySet<number>;
}
