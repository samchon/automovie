/** Closed inside of a cut, as the choice between strips and single hairs asks for it. */
export interface IHumanHairMass {
  /** Share of its way on which a hair lies apart outside the mass, zero to one. */
  readonly outside: (hair: number) => number;
}
