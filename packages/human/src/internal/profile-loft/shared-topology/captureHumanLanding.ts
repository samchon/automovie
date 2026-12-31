/**
 * Preserve the signed projection of a failed face at each construction
 * stage. Positions and normals may change independently on a landing.
 * Include the guide diagonal even after a change of connectivity.
 */
export function captureHumanLanding(
  guide: Uint32Array,
  orientation: number,
  px: Float64Array,
  py: Float64Array,
  pz: Float64Array,
  nx: Float64Array,
  ny: Float64Array,
  nz: Float64Array,
): {
  (face: number, final: Uint32Array): string;
  restoreDirection(v: number): void;
} {
  type Axes = readonly [Float64Array, Float64Array, Float64Array];
  const initial: Axes = [px.slice(0, nx.length), py.slice(0, nx.length), pz.slice(0, nx.length)];
  const directions: Axes = [nx.slice(), ny.slice(), nz.slice()];
  const landed: Axes = [px, py, pz];
  const slopes: Axes = [nx, ny, nz];
  const report = (face: number, final: Uint32Array): string => {
    const i: number = 3 * face;
    const a: number = guide[i]!, b: number = guide[i + 1]!, c: number = guide[i + 2]!;
    const signed = ([x, y, z]: Axes, [u, v, w]: Axes): number => {
      const dx: number = x[b]! - x[a]!, dy: number = y[b]! - y[a]!, dz: number = z[b]! - z[a]!;
      const ex: number = x[c]! - x[a]!, ey: number = y[c]! - y[a]!, ez: number = z[c]! - z[a]!;
      return orientation * ((dy * ez - dz * ey) * (u[a]! + u[b]! + u[c]!) +
        (dz * ex - dx * ez) * (v[a]! + v[b]! + v[c]!) +
        (dx * ey - dy * ex) * (w[a]! + w[b]! + w[c]!));
    };
    const replaced: boolean = [a, b, c].some((id) =>
      id !== final[i] && id !== final[i + 1] && id !== final[i + 2]);
    return `Face ${face} ${replaced ? "replaced" : "retained"} guide triangle (${a}, ${b}, ${c}). ` +
      `Signed projections in mm² with original positions and directions ${signed(initial, directions)}, ` +
      `landed positions alone ${signed(landed, directions)}, field normals alone ${signed(initial, slopes)}, ` +
      `and both ${signed(landed, slopes)}.`;
  };
  return Object.assign(report, {
    restoreDirection(v: number): void {
      nx[v] = directions[0][v]!;
      ny[v] = directions[1][v]!;
      nz[v] = directions[2][v]!;
    },
  });
}
