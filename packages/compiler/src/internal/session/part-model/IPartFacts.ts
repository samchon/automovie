/** What the declaration of one part model says by itself, without the models that it refers to. */
export interface IPartFacts {
  /** Whether the model has a seed of its own, which one given from outside does not pass. */
  readonly seeded: boolean;

  /** Whether a seed given to its root decides anything in its own tree. */
  readonly draws: boolean;

  /** Each model that it refers to, once. */
  readonly references: readonly {
    readonly id: string;

    /** Whether a seed given to the root comes as far as one of the references. */
    readonly reached: boolean;
  }[];
}
