/** The subjects reached by each hit source before target readers are bound. */
export interface ITargetDemand {
  /** Subjects reached by a melee strike or a blast, needing collider and region bones. */
  readonly contacts: ReadonlySet<string>;

  /** Subjects struck by a prop flight, needing region bones alone. */
  readonly regions: ReadonlySet<string>;
}
