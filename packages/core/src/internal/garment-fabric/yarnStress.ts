/** Second Piola tension per rest width for a squared yarn stretch. */
export function yarnStress(modulus: number, squaredStretch: number): number {
  return modulus * ((squaredStretch - 1) / 2);
}
