import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";

/** Place a previously compiled assembly under another space path. The assembly's
 * own keys and geometry stay local. Its provenance starts at the new root. */
export function scopePartAssembly(
  source: IAutoMovieGeometryPartCompiled,
  id: string,
): IAutoMovieGeometryPartCompiled {
  const path = (prior: readonly string[]): [string, ...string[]] => [id, ...prior.slice(1)];
  const scope = <T extends { readonly occurrence: readonly string[] }>(row: T): T =>
    ({ ...row, occurrence: path(row.occurrence) });
  const table = <T extends { readonly occurrence: readonly string[] }>(
    rows: Readonly<Record<string, T>>,
  ): Record<string, T> => Object.fromEntries(
    Object.entries(rows).map(([name, row]) => [name, scope(row)]),
  );
  return {
    ...source,
    id,
    model: { ...source.model, id, name: id },
    scene: { ...source.scene, id, name: id },
    features: source.features.map((feature) => ({
      ...feature, source: { ...feature.source, path: path(feature.source.path) },
    })),
    ports: table(source.ports),
    controls: table(source.controls),
    sites: table(source.sites),
    bands: table(source.bands),
    boundaries: table(source.boundaries),
    seams: source.seams.map((seam) => ({
      ...seam,
      assembly: path(seam.assembly),
      a: seam.a && scope(seam.a),
      b: seam.b && scope(seam.b),
    })),
    occurrences: source.occurrences.map((row) => ({ ...row, path: path(row.path) })),
  };
}
