/** Face the palm into the cylinder with grip Z along the shaft. */
export function transverseWrap(sign: number) {
  return { x: sign * Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 };
}
