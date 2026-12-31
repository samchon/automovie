import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurfaceNet } from "../IHumanSurfaceNet";

/** Read both walls in the order in which the section planes were drawn. */
export function humanRimPartners(
  boundaries: Readonly<Record<string, Int32Array>>,
  notes: IAutoMovieConstructionDiagnostic[],
): IHumanSurfaceNet["rims"] {
  const rims: Record<string, readonly [Int32Array, Int32Array]> = {};
  const missing = (node: string, detail: string): void => {
    notes.push({ node, contract: "opposing margins have separate ordered material rows", detail });
  };
  for (const name of ["lip", "slit"]) {
    const upper: Int32Array | undefined = boundaries[name + ".upper"];
    const lower: Int32Array | undefined = boundaries[name + ".lower"];
    if (!upper && !lower) continue;
    if (!upper || !lower || upper.length !== lower.length || upper.length < 3) {
      missing(name, `The two paths have ${upper?.length ?? 0} and ${lower?.length ?? 0} rows.`);
      continue;
    }
    const last: number = upper.length - 1;
    const unique: Set<number> = new Set(upper);
    for (let i = 1; i < last; ++i) unique.add(lower[i]!);
    if (upper[0] !== lower[0] || upper[last] !== lower[last] || unique.size !== 2 * last) {
      missing(name, "Only the two commissures may share physical rows.");
      continue;
    }
    rims[name] = [upper, lower];
  }
  for (const suffix of ["", ".right"]) for (const edge of ["front", "back"]) {
    const name: string = "lid." + edge + suffix;
    const loop: Int32Array | undefined = boundaries[name];
    if (!loop) continue;
    const half: number = loop.length / 2;
    if (half < 2 || loop.length % 2 || new Set(loop).size !== loop.length) {
      missing(name, `Cannot pair ${loop.length} lid stations across both canthi.`);
      continue;
    }
    // Station zero is just below the temporal canthus. Its mate is
    // the last station, just above it, including on an independent eye.
    rims[name] = [loop.slice(half).reverse(), loop.subarray(0, half)];
  }
  return rims;
}
