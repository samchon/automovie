import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { createGarmentError } from "./createGarmentError";
import { listGarmentBends } from "./listGarmentBends";

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
type Point = IAutoMovieGarmentDeclaration.Point;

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
  const computed: string[] = (declaration.figures ?? []).map(({ id }) => id);
  /** Refuse an amount that names no figure. */
  function amount(axis: string, value: IAutoMovieGarmentDeclaration.Amount | undefined): void {
    if (typeof value === "string" && !computed.includes(value))
      refuse(axis, value, `"${value}" is no figure`);
  }
  name("unknowns", unknowns);
  name("figures", computed);
  for (const { id, from, above, below } of declaration.unknowns ?? []) {
    amount(`unknowns[${id}]`, from);
    amount(`unknowns[${id}]`, above);
    amount(`unknowns[${id}]`, below);
  }
  // A coordinate reads both by name, so no name is both.
  for (const id of computed)
    if (unknowns.includes(id)) refuse("figures", id, `"${id}" also names an unknown`);
  name("pieces", declaration.pieces.map(({ id }) => id));
  name("seams", declaration.seams.map(({ id }) => id));
  name("closures", (declaration.closures ?? []).map(({ id }) => id));
  if (!declaration.pieces.length)
    refuse("pieces", [], "a garment has at least one piece");
  /** Check figures and points where only `known` points have names. */
  function read(axis: string, known: ReadonlySet<string>) {
    const figures = (...values: (Coordinate | undefined)[]): void => {
      for (const value of values) {
        if (typeof value !== "object") continue;
        for (const id of Object.keys(value.plus ?? {}))
          if (!unknowns.includes(id) && !computed.includes(id))
            refuse(axis, value, `"${id}" is no declared unknown or figure`);
        for (const { from, to } of value.of ?? []) points(from, to);
      }
    };
    const points = (...values: readonly Point[]): void => {
      for (const value of values)
        if (typeof value !== "string") figures(value.x, value.y);
        else if (!known.has(value))
          refuse(axis, value, `"${value}" is no point found before it`);
    };
    const curve = (value: IAutoMovieGarmentDeclaration.ICurve): void =>
      points(value.from, ...listGarmentBends(value), value.to);
    return { figures, points, curve };
  }
  for (const piece of declaration.pieces) {
    const axis: string = `pieces[${piece.id}]`;
    const known: Set<string> = new Set();
    name(`${axis}.points`, (piece.points ?? []).map(({ id }) => id));
    for (const one of piece.points ?? []) {
      const { figures, points, curve } = read(`${axis}.points[${one.id}]`, known);
      switch (one.type) {
        case "point":
          figures(one.x, one.y);
          break;
        case "shift":
          points(one.from);
          figures(one.degrees, one.length);
          break;
        case "toward":
          points(one.from, one.to);
          figures(one.fraction, one.length);
          if ((one.fraction === undefined) === (one.length === undefined))
            refuse(`${axis}.points[${one.id}]`, one, "one of `fraction` and `length` states how far");
          break;
        case "rotate":
          points(one.point, one.about);
          figures(one.degrees);
          break;
        case "meet":
          points(...one.a, ...one.b);
          break;
        case "clamp":
          points(one.point);
          figures(one.minimum, one.maximum);
          if (one.minimum === undefined && one.maximum === undefined)
            refuse(`${axis}.points[${one.id}]`, one, "one of `minimum` and `maximum` states a level");
          break;
        case "tangent":
          points(one.from, one.to);
          figures(one.start, one.end);
          if (one.start === undefined && one.end === undefined)
            refuse(`${axis}.points[${one.id}]`, one, "one of `start` and `end` states a direction");
          break;
        case "cross":
          curve(one.curve);
          figures(one.x, one.y);
          if ((one.x === undefined) === (one.y === undefined))
            refuse(`${axis}.points[${one.id}]`, one, "one of `x` and `y` states where it crosses");
          break;
        case "along":
          curve(one.curve);
          figures(one.fraction, one.length);
          if ((one.fraction === undefined) === (one.length === undefined))
            refuse(`${axis}.points[${one.id}]`, one, "one of `fraction` and `length` states how far");
          break;
      }
      known.add(one.id);
    }
    name(`${axis}.runs`, piece.runs.map(({ id }) => id));
    if (piece.runs.length < 2)
      refuse(`${axis}.runs`, piece.runs, "a stitch loop has at least two runs");
    if (piece.placement) {
      const { pivot, translation, turn } = piece.placement;
      const { figures, points } = read(`${axis}.placement`, known);
      if (pivot !== undefined) points(pivot);
      figures(translation.x, translation.y, translation.z, turn?.y, turn?.z);
    }
    for (const run of piece.runs) {
      const path: string = `${axis}.runs[${run.id}]`;
      const { points, curve } = read(path, known);
      points(run.from, ...listGarmentBends(run), ...(run.through ?? []));
      if (run.along) curve(run.along);
      if ([run.through, run.bend, run.along].filter((one) => one !== undefined).length > 1)
        refuse(path, run, "a run takes one of `through`, `bend` and `along`");
      if (run.segments === undefined
          ? run.bend !== undefined || run.along !== undefined
          : run.through !== undefined ||
            !(Number.isInteger(run.segments) && run.segments >= 1))
        refuse(`${path}.segments`, run.segments,
          "a curve requires whole segments, and corners have their own steps");
    }
    for (const dart of piece.darts ?? []) {
      if (!piece.runs.some(({ id }) => id === dart.run))
        refuse(`${axis}.darts`, dart, `"${dart.run}" is no run of "${piece.id}"`);
      read(`${axis}.darts`, known).figures(dart.at, dart.intake, dart.depth);
    }
  }
  const solved: string[] = [];
  for (const [i, { unknowns: ids, lengths, first }] of (declaration.solve ?? []).entries()) {
    const axis: string = `solve[${i}]`;
    solved.push(...ids);
    for (const id of ids)
      if (!unknowns.includes(id)) refuse(axis, id, `"${id}" is no declared unknown`);
    if (!ids.length || !lengths.length ||
        (first ? ids.length > 1 : lengths.length < ids.length))
      refuse(axis, ids, first
        ? "one unknown closes the nearest of some lengths"
        : "each unknown needs an equation of its own");
    for (const { runs, equals } of lengths) {
      if (!runs.length) refuse(axis, lengths, "a length belongs to some runs");
      amount(axis, typeof equals === "object" ? equals.plus : equals);
      for (const { piece, run } of [...runs, ...(typeof equals === "object" ? equals.runs : [])])
        if (!declaration.pieces.find(({ id }) => id === piece)?.runs.some(({ id }) => id === run))
          refuse(axis, run, `"${run}" is absent from "${piece}"`);
    }
  }
  for (const id of unknowns)
    if (solved.filter((one) => one === id).length !== 1)
      refuse("unknowns", id, `"${id}" is solved in exactly one step`);
  for (const { path, value, ...range } of declaration.limits ?? []) {
    for (const one of [range.above, range.below, range.minimum, range.maximum]) amount(path, one);
    if (typeof value === "object" && "across" in value) {
      if (!value.across.length) refuse(path, value, "a width belongs to some pieces");
      for (const { piece, point } of value.across) {
        const found = declaration.pieces.find(({ id }) => id === piece);
        if (found)
          read(path, new Set((found.points ?? []).map(({ id }) => id))).points(point);
        else refuse(path, value, `"${piece}" is no piece of the garment`);
      }
    } else read(path, new Set()).figures(value);
  }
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
