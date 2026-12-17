import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { createGarmentError } from "./createGarmentError";
import { findGarmentRun } from "./findGarmentRun";
import { listGarmentBends } from "./listGarmentBends";

/** Refuse repeated names, absent references and runs stated in two ways. */
export function checkGarmentReferences(
  declaration: IAutoMovieGarmentDeclaration,
): IAutoMovieArchetypeError[] {
  const errors: IAutoMovieArchetypeError[] = [];
  function refuse(axis: string, value: unknown, reason: string): void {
    errors.push(createGarmentError(declaration, axis, value, reason));
  }
  function name(axis: string, ids: readonly string[]): void {
    const seen: Set<string> = new Set();
    for (const id of ids) {
      if (!id.trim() || seen.has(id))
        refuse(axis, id, `"${id}" is empty or names two of ${axis}`);
      seen.add(id);
    }
  }
  const unknowns: string[] = (declaration.unknowns ?? []).map(({ id }) => id);
  name("unknowns", unknowns);
  name("pieces", declaration.pieces.map(({ id }) => id));
  name("seams", declaration.seams.map(({ id }) => id));
  name("closures", (declaration.closures ?? []).map(({ id }) => id));
  if (!declaration.pieces.length)
    refuse("pieces", [], "a garment has at least one piece");
  function read(
    axis: string,
    ...coordinates: (IAutoMovieGarmentDeclaration.Coordinate | undefined)[]
  ): void {
    for (const one of coordinates)
      if (typeof one === "object")
        for (const id of Object.keys(one.plus))
          if (!unknowns.includes(id))
            refuse(axis, one, `"${id}" is no declared unknown`);
  }
  for (const piece of declaration.pieces) {
    const axis: string = `pieces[${piece.id}]`;
    name(`${axis}.runs`, piece.runs.map(({ id }) => id));
    if (piece.runs.length < 2)
      refuse(`${axis}.runs`, piece.runs, "a stitch loop has at least two runs");
    read(`${axis}.placement`, piece.placement?.pivot?.x, piece.placement?.pivot?.y);
    for (const run of piece.runs) {
      const path: string = `${axis}.runs[${run.id}]`;
      for (const point of [run.from, ...listGarmentBends(run), ...(run.through ?? [])])
        read(path, point.x, point.y);
      if ([run.through, run.bend, run.like].filter(Boolean).length > 1)
        refuse(path, run, "a run takes one of `through`, `bend` and `like`");
      if (run.segments === undefined
          ? run.bend !== undefined
          : run.through !== undefined || run.like !== undefined ||
            !(Number.isInteger(run.segments) && run.segments >= 1))
        refuse(`${path}.segments`, run.segments,
          "`bend` requires whole segments, and corners and images have their own steps");
      if (run.like) {
        const source = findGarmentRun(declaration, run.like.piece, run.like.run);
        if (!source || source.run.like)
          refuse(`${path}.like`, run.like, "the run to reflect is absent or an image itself");
      }
    }
    for (const dart of piece.darts ?? [])
      if (!findGarmentRun(declaration, piece.id, dart.run))
        refuse(`${axis}.darts`, dart, `"${dart.run}" is no run of "${piece.id}"`);
  }
  for (const length of declaration.lengths ?? [])
    for (const id of length.runs) {
      const found = findGarmentRun(declaration, length.piece, id);
      if (!found || found.run.like)
        refuse(`lengths[${length.piece}]`, id,
          `"${id}" is absent from "${length.piece}" or takes its length from another run`);
    }
  for (const limit of declaration.limits ?? []) read(limit.path, limit.value);
  const openings: Set<string | undefined> = new Set(
    declaration.pieces.flatMap(({ runs }) => runs.map(({ opening }) => opening)),
  );
  for (const [axis, list] of [
    ["passages", declaration.passages ?? []],
    ["holds", declaration.holds ?? []],
  ] as const)
    for (const one of list)
      if (!openings.has(one.opening))
        refuse(axis, one, `"${one.opening}" is no opening of the garment`);
  if (declaration.density === null && (declaration.passages ?? []).length)
    refuse("passages", declaration.passages, "only a sewn garment has a passage to measure");
  return errors;
}
