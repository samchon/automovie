/** A single draw's seed or a batch's fixed seed with prepared stream words. */
export type ProceduralSeed =
  | number
  | ((layer: number) => readonly [number, number, number]);
