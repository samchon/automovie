import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDart,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { GarmentCoordinateReader } from "./GarmentCoordinateReader";
import { createGarmentError } from "./createGarmentError";
import { findGarmentRun } from "./findGarmentRun";
import { foldGarmentDart } from "./foldGarmentDart";
import { mirrorGarmentPanel } from "./mirrorGarmentPanel";
import { reflectGarmentRun } from "./reflectGarmentRun";
import { sampleGarmentRun } from "./sampleGarmentRun";

/** Draw one piece with its darts once the unknowns are solved. */
export function traceGarmentPiece(
  declaration: IAutoMovieGarmentDeclaration,
  piece: IAutoMovieGarmentDeclaration.IPiece,
  read: GarmentCoordinateReader,
  errors: IAutoMovieArchetypeError[],
): IAutoMovieGarmentPanel {
  const axis: string = `pieces[${piece.id}]`;
  const edges = piece.runs.map((run) => {
    const { id, allowance, opening, notches, like } = run;
    const { end } = findGarmentRun(declaration, piece.id, id)!;
    const points: IAutoMovieVector2[] = like
      ? image(like, run.from, end, `${axis}.runs[${id}].like`)
      : sampleGarmentRun(run, end, read);
    return {
      id,
      points,
      allowance,
      ...(opening === undefined ? {} : { opening }),
      ...(notches === undefined ? {} : { notches }),
    };
  });
  const darts: IAutoMovieGarmentDart[] = (piece.darts ?? []).flatMap((dart) => {
    const fold: IAutoMovieGarmentDart | null = foldGarmentDart(
      dart,
      edges.find(({ id }) => id === dart.run)!.points,
    );
    if (fold) return [fold];
    errors.push(createGarmentError(declaration, `${axis}.darts`, dart,
      `a dart of some width and depth has its mouth on "${dart.run}", which runs level`));
    return [];
  });
  const panel: IAutoMovieGarmentPanel = {
    id: piece.id,
    grain: piece.grain,
    edges,
    ...(darts.length ? { darts } : {}),
  };
  return piece.mirror ? mirrorGarmentPanel(panel) : panel;

  function image(
    like: IAutoMovieGarmentDeclaration.ILikeness,
    from: IAutoMovieGarmentDeclaration.IPoint,
    to: IAutoMovieGarmentDeclaration.IPoint,
    path: string,
  ): IAutoMovieVector2[] {
    const source = findGarmentRun(declaration, like.piece, like.run)!;
    const a: IAutoMovieVector2 = { x: read(from.x), y: read(from.y) };
    const b: IAutoMovieVector2 = { x: read(to.x), y: read(to.y) };
    const points: IAutoMovieVector2[] = reflectGarmentRun(
      sampleGarmentRun(source.run, source.end, read), a, b,
    );
    const between = (x: number, u: number, v: number): boolean =>
      x >= Math.min(u, v) && x <= Math.max(u, v);
    if (like.within &&
        !points.every((p) => between(p.x, a.x, b.x) && between(p.y, a.y, b.y)))
      errors.push(createGarmentError(declaration, path, points,
        `the image of "${like.run}" leaves the rectangle between its ends`));
    return points;
  }
}
