import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDart,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentPanel,
} from "@automovie/interface";

import type { IGarmentDrawing } from "./IGarmentDrawing";
import { createGarmentError } from "./createGarmentError";
import { foldGarmentDart } from "./foldGarmentDart";
import { mirrorGarmentPanel } from "./mirrorGarmentPanel";

/** Cut one drawn piece with its darts once the unknowns are solved. */
export function traceGarmentPiece(
  declaration: IAutoMovieGarmentDeclaration,
  piece: IAutoMovieGarmentDeclaration.IPiece,
  drawing: IGarmentDrawing,
  errors: IAutoMovieArchetypeError[],
): IAutoMovieGarmentPanel {
  const axis: string = `pieces[${piece.id}]`;
  for (const id of drawing.lost)
    errors.push(createGarmentError(declaration, `${axis}.points[${id}]`,
      piece.points!.find((one) => one.id === id),
      `no one place in "${piece.id}" is "${id}"`));
  const edges = piece.runs.map(({ id, allowance, opening, notches, through }) => ({
    id,
    points: drawing.run(id),
    allowance,
    ...(through ? {} : { sampled: true }),
    ...(opening === undefined ? {} : { opening }),
    ...(notches === undefined ? {} : { notches }),
  }));
  const darts: IAutoMovieGarmentDart[] = (piece.darts ?? []).flatMap((dart) => {
    const fold: IAutoMovieGarmentDart | null = foldGarmentDart(
      dart.run,
      edges.find(({ id }) => id === dart.run)!.points,
      {
        at: drawing.read(dart.at),
        from: dart.from ?? "start",
        intake: drawing.read(dart.intake),
        depth: drawing.read(dart.depth),
      },
    );
    if (fold) return [fold];
    errors.push(createGarmentError(declaration, `${axis}.darts`, dart,
      `a dart of some width and depth has its mouth on "${dart.run}"`));
    return [];
  });
  const panel: IAutoMovieGarmentPanel = {
    id: piece.id,
    grain: piece.grain,
    edges,
    ...(darts.length ? { darts } : {}),
  };
  return piece.mirror ? mirrorGarmentPanel(panel) : panel;
}
