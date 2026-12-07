import type {
  IAutoMovieBuiltElement,
  IAutoMovieEnvironmentOpeningClearance,
  IAutoMovieModel,
  IAutoMovieOpeningClearance,
  IAutoMovieOpeningSweep,
  IAutoMoviePlanarPoint,
  IAutoMoviePropBox,
  IAutoMovieSubjectBox,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineStaging } from "../../film/AutoMovieEngineStaging";
import {
  environmentWorldMatrices,
} from "../built-operation/environmentWorldMatrices";
import { openingSweepEnvelope } from "../built-operation/openingSweepEnvelope";
import { restingFrame } from "../built-operation/restingFrame";
import { transformPoint } from "../matrix/matrix4/transformPoint";
import { modelRestExtent } from "../model-rest-geometry/modelRestExtent";
import {
  prepareTransformedBoxBounds,
} from "../rigid-transforms/rigidMotionGeometry/prepareTransformedBoxBounds";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IPiece } from "./IPiece";
import type { Sweep } from "./Sweep";
import { boxesMeet } from "./boxesMeet";
import { preparePlanarHull } from "./preparePlanarHull";
import { slidingSweep } from "./slidingSweep";
import { turningSweep } from "./turningSweep";

export function environmentOpeningClearance(
  props: IAutoMovieEnvironmentOpeningClearance.IProps,
): IAutoMovieOpeningClearance[] {
  const pieces: IPiece[] = [];
  const hullOf: (
    points: readonly IAutoMovieVector3[],
  ) => IAutoMoviePlanarPoint[] = preparePlanarHull();
  for (const piece of props.set) {
    const model: IAutoMovieModel | undefined = props.models.find(
      (candidate: IAutoMovieModel): boolean => candidate.id === piece.model,
    );
    const rest: IAutoMoviePropBox | null =
      model === undefined
        ? null
        : modelRestExtent(model);
    if (rest === null) continue;
    const matrix: number[] = AutoMovieEngineStaging.setPieceMatrix(piece);
    const corners: IAutoMovieVector3[] = [];
    for (const x of [rest.min.x, rest.max.x])
      for (const y of [rest.min.y, rest.max.y])
        for (const z of [rest.min.z, rest.max.z])
          corners.push(
            transformPoint(matrix, { x, y, z }),
          );
    const box: IAutoMovieSubjectBox =
      prepareTransformedBoxBounds(rest)(matrix);
    pieces.push({
      node: piece.node,
      box,
      hull: hullOf(corners),
      low: box.min.y,
      high: box.max.y,
    });
  }

  const findings: IAutoMovieOpeningClearance[] = [];
  for (const environment of props.buildings) {
    const owns = (node: string): boolean =>
      environment.elements.some(
        (element: IAutoMovieBuiltElement): boolean =>
          element.model !== null && `${environment.id}/${element.id}` === node,
      );
    const staged: number[][] =
      environmentWorldMatrices(environment);
    const others: IPiece[] = pieces.filter(
      (piece: IPiece): boolean => !owns(piece.node),
    );
    for (const opening of environment.openings) {
      if (opening.operation === undefined) continue;
      // The envelope is solved only when a panel needs the box comparison.
      let envelope: IAutoMovieOpeningSweep[] | null = null;
      for (const [index, panel] of opening.operation.panels.entries()) {
        const base: number[] = restingFrame(environment, staged, panel);
        const motion: IAutoMovieTravelMotion = panel.motion;
        const sweep: Sweep | null =
          motion.kind === "revolute"
            ? turningSweep(base, panel, motion)
            : slidingSweep(base, panel, motion);
        for (const piece of others) {
          const where: IAutoMovieOpeningClearance.IBase = {
            building: environment.id,
            opening: opening.id,
            panel: panel.id,
            node: piece.node,
          };
          if (sweep !== null) {
            const blockedAt: number | null = sweep(piece);
            if (blockedAt !== null)
              findings.push({ ...where, basis: "exact", blockedAt });
            continue;
          }
          if (envelope === null)
            envelope = openingSweepEnvelope(environment, opening.id);
          if (boxesMeet(envelope[index]!, piece.box))
            findings.push({ ...where, basis: "bounds", blockedAt: null });
        }
      }
    }
  }
  return findings.sort(
    (
      left: IAutoMovieOpeningClearance,
      right: IAutoMovieOpeningClearance,
    ): number =>
      compareCodeUnits(left.building, right.building) ||
      compareCodeUnits(left.opening, right.opening) ||
      compareCodeUnits(left.panel, right.panel) ||
      compareCodeUnits(left.node, right.node),
  );
}
