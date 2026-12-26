/** Every point that the physical sources of a mesh name. */
export interface IPhysicalSources {
  /** How many points there are, which every reference stays below. */
  readonly count: number;

  /** Read the point that a vertex references. */
  readonly at: (reference: number) => IPhysicalSources.IPoint;
}
export namespace IPhysicalSources {
  /** One point by its own identity. */
  export interface IPoint {
    domain: string;
    id: number;
  }
}
