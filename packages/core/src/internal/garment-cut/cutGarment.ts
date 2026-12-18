import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
} from "@automovie/interface";

import { garmentSeams } from "../garment-seams/garmentSeams";
import { createModelError } from "../model-compiler/createModelError";
import { checkGarmentLimits } from "./checkGarmentLimits";
import { checkGarmentReferences } from "./checkGarmentReferences";
import { createGarmentError } from "./createGarmentError";
import { drawGarmentPiece } from "./drawGarmentPiece";
import { evaluateGarmentFigures } from "./evaluateGarmentFigures";
import { markGarmentSeam } from "./markGarmentSeam";
import { measureGarmentWidth } from "./measureGarmentWidth";
import { mirrorGarmentPoint } from "./mirrorGarmentPoint";
import { outlineGarmentPanel } from "./outlineGarmentPanel";
import { passGarmentOpening } from "./passGarmentOpening";
import { readGarmentFigure } from "./readGarmentFigure";
import { selectGarmentDeclaration } from "./selectGarmentDeclaration";
import { solveGarmentUnknowns } from "./solveGarmentUnknowns";
import { traceGarmentPiece } from "./traceGarmentPiece";

/**
 * Solve, draw and sew a declared garment. Each stage reports all its findings
 * before the next one reads its results.
 */
export function cutGarment(
  declared: IAutoMovieGarmentDeclaration,
): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieArchetypeError, null> {
  const errors: IAutoMovieArchetypeError[] = [];
  const stated = (limit: IAutoMovieGarmentLimit): boolean => typeof limit.value === "number" &&
    [limit.above, limit.below, limit.minimum, limit.maximum].every((one) => typeof one !== "string");
  // The figures decide which elements the garment is drawn with.
  const figures: Record<string, number> = evaluateGarmentFigures(declared, errors);
  if (errors.length) {
    // A stated number reads no figure, so its own range names a bad input first.
    const inputs = checkGarmentLimits(
      declared,
      (declared.limits ?? []).filter((limit) => stated(limit) && limit.when === undefined),
      (value) => value as number,
    );
    if (inputs.length) errors.splice(0, errors.length, ...inputs);
    return refused();
  }
  const declaration: IAutoMovieGarmentDeclaration = selectGarmentDeclaration(declared, figures, errors);
  if (errors.length) return refused();
  const { name, pieces, seams, density, spacing } = declaration;
  const closures = declaration.closures ?? [];
  const limits = declaration.limits ?? [];
  // A figure that reads no unknown, point or width is known before drawing.
  const early = ({ value }: IAutoMovieGarmentLimit): boolean =>
    typeof value === "number" || (!("across" in value) && !value.of?.length &&
      Object.keys(value.plus ?? {}).every((id) => Object.hasOwn(figures, id)));
  errors.push(
    ...checkGarmentReferences(declaration),
    ...checkGarmentLimits(
      declaration,
      limits.filter(early),
      (value) => readGarmentFigure(value as IAutoMovieGarmentDeclaration.Coordinate, figures,
        () => ({ x: NaN, y: NaN })),
      figures,
    ),
  );
  if (errors.length) return refused();

  const solution: Record<string, number> = solveGarmentUnknowns(declaration, errors, figures);
  if (errors.length) return refused();
  const drawings = pieces.map((piece) => drawGarmentPiece(piece, solution));
  let panels: readonly IAutoMovieGarmentPanel[] = pieces.map((piece, i) =>
    traceGarmentPiece(declaration, piece, drawings[i]!, errors));
  errors.push(...checkGarmentLimits(
    declaration,
    limits.filter((limit) => !early(limit)),
    (value) => typeof value === "object" && "across" in value
      ? value.across.reduce((sum, { piece, point }) => {
          const i: number = pieces.findIndex(({ id }) => id === piece);
          return sum + measureGarmentWidth(panels[i]!, drawings[i]!.point(point).y);
        }, 0)
      : readGarmentFigure(value, solution, () => ({ x: NaN, y: NaN })),
    figures,
  ));
  if (errors.length) return refused();
  for (const seam of seams) if (seam.mark) panels = markGarmentSeam(panels, seam);
  const outlines = panels.flatMap((panel) =>
    outlineGarmentPanel(declaration, panel, errors) ?? []);
  for (const closure of closures)
    for (const { panel, point } of [closure.left, closure.right])
      if (!panels.find(({ id }) => id === panel)?.edges.some(({ points }) =>
        points.some((p) => p.x === point.x && p.y === point.y)))
        errors.push(createGarmentError(declaration, `closures[${closure.id}]`, point,
          `"${panel}" has no outline point there to join`));
  if (errors.length) return refused();

  let topology: IAutoMovieGarmentTopology | null = null;
  if (density !== null) {
    const sewn = garmentSeams({ panels }, seams, density, spacing);
    if (!sewn.success) {
      errors.push(...sewn.errors.map((source) =>
        createModelError({
          kind: "parameter",
          archetype: name,
          axis: source.path,
          value: source.value,
          reason: source.reason,
          fix: source.fix,
          source,
        })));
      return refused();
    }
    topology = sewn.value;
    for (const { opening, girth } of declaration.passages ?? []) {
      const passes: number | null = passGarmentOpening(topology, opening);
      if (passes === null || !(passes >= girth))
        errors.push(createGarmentError(declaration, `passages[${opening}]`, girth,
          passes === null
            ? `"${opening}" is not one closed rim`
            : `"${opening}" passes ${passes} m at most`));
    }
    if (errors.length) return refused();
  }
  return {
    success: true,
    value: {
      name,
      pattern: { panels },
      outlines,
      solution,
      seams,
      closures,
      density,
      topology,
      holds: declaration.holds ?? [],
      placements: Object.fromEntries(
        pieces.flatMap(({ id, mirror, placement }, i) => {
          if (!placement) return [];
          const { translation, turn, pivot = { x: 0, y: 0 } } = placement;
          const point = drawings[i]!.point(pivot);
          const read = (value: IAutoMovieGarmentDeclaration.Coordinate): number =>
            readGarmentFigure(value, solution, drawings[i]!.point);
          return [[id, {
            pivot: mirror ? mirrorGarmentPoint(point) : point,
            translation: { x: read(translation.x), y: read(translation.y), z: read(translation.z) },
            turn: { y: read(turn?.y ?? 0), z: read(turn?.z ?? 0) },
          }]];
        }),
      ),
    },
  };

  function refused(): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
    return { success: false, value: null, errors };
  }
}
