/** A place of the refined cloth as weights on points of the coarser one. The weights sum to one. */
export type IGarmentStencil = readonly (readonly [point: number, weight: number])[];
