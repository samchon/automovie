import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";

/** Place a previously compiled assembly under another space path. A root
 * leaf takes its name from the placement. Names inside an assembly stay local. */
export function scopePartAssembly(
  source: IAutoMovieGeometryPartCompiled,
  id: string,
): IAutoMovieGeometryPartCompiled {
  const only = source.occurrences[0];
  if (source.occurrences.length === 1 && only?.path.length === 1 && !only.imported && only.partIds.length)
    source = nameLeaf(source, id);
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
    scene: {
      ...source.scene, id, name: id,
      ...(source.scene.drawingGroups && { drawingGroups: source.scene.drawingGroups.map(scope) }),
    },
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
    ...(source.drawingGroups !== undefined
      ? {
          drawingGroups: source.drawingGroups.map((group) => ({
            ...group,
            occurrence: path(group.occurrence),
          })),
        }
      : {}),
  };
}

/** Rename just the records keyed by a root leaf's forms, retaining their geometry and inertia. */
function nameLeaf(
  source: IAutoMovieGeometryPartCompiled,
  id: string,
): IAutoMovieGeometryPartCompiled {
  const names = new Map<string, string>();
  const parts = source.model.parts.map((part, index) => {
    const key = source.model.parts.length === 1 ? id : JSON.stringify([id, index]);
    names.set(part.id, key);
    return { ...part, id: key, name: id };
  });
  const name = (prior: string): string => names.get(prior)!;
  const table = <T>(rows: Readonly<Record<string, T>>): Record<string, T> =>
    Object.fromEntries(Object.entries(rows).map(([key, row]) => [name(key), row]));
  const masses = table(source.masses);
  return {
    ...source,
    model: {
      ...source.model,
      parts,
      masses,
      cells: new Map(Array.from(source.model.cells, ([key, cell]) => [name(key), cell] as const)),
      surfaces: table(source.model.surfaces),
      yields: table(source.model.yields),
    },
    scene: {
      ...source.scene,
      parts,
      ...(source.scene.fits && { fits: source.scene.fits.map((fit) => ({
        ...fit, parts: fit.parts.map((part) => names.get(part) ?? part),
      })) }),
      ...(source.scene.drawingGroups && {
        drawingGroups: source.scene.drawingGroups.map((group) => ({
          ...group, partId: names.get(group.partId) ?? group.partId,
        })),
      }),
    },
    masses,
    moments: table(source.moments),
    links: table(source.links),
    solids: Object.fromEntries(Object.entries(source.solids).map(([key, shapes]) =>
      [name(key), shapes.map((shape) => ({ ...shape, id: name(key) }))])),
    fixedParts: source.fixedParts.map(name),
    unweighed: source.unweighed.map(name),
    ...(source.unknownMass && { unknownMass: source.unknownMass.map(name) }),
    ...(source.deferredMass && { deferredMass: source.deferredMass.map((item) =>
      ({ ...item, partId: name(item.partId) })) }),
    ...(source.pendingAllocated && { pendingAllocated: source.pendingAllocated.map((item) => ({
      ...item,
      cells: item.cells.map((cell) => ({ ...cell, partId: name(cell.partId) })),
    })) }),
    ...(source.looseParts && { looseParts: source.looseParts.map(name) }),
    ...(source.forms && {
      forms: source.forms.map((entry) => ({
        ...entry,
        form: {
          ...entry.form,
          solidId: names.get(entry.form.solidId) ?? entry.form.solidId,
          replace: entry.form.replace.map((pid) => names.get(pid) ?? pid),
        },
      })),
    }),
    features: source.features.map((row) => ({ ...row, partId: name(row.partId) })),
    contacts: source.contacts.map((row) => ({ ...row, part: name(row.part) })),
    boundaries: Object.fromEntries(Object.entries(source.boundaries).map(([key, row]) =>
      [key, { ...row, partIds: row.partIds.map(name) }])),
    occurrences: source.occurrences.map((row) => ({ ...row, partIds: row.partIds.map(name) })),
    ...(source.drawingGroups !== undefined
      ? {
          drawingGroups: source.drawingGroups.map((group) => ({
            ...group,
            partId: names.get(group.partId) ?? group.partId,
          })),
        }
      : {}),
  };
}
