import type {
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieMovablePanel,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { environmentWorldMatrices } from "../built-operation/environmentWorldMatrices";
import { transformPoint } from "../matrix/matrix4/transformPoint";
import { polygonInside } from "../planar-outline/polygonInside";
import { inverse as inverseOwner } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { subtract } from "../vectors/vector3/subtract";

export function validateBuiltPanelFit(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  faces: ReadonlyMap<string, IAutoMovieBoundaryFace>,
  hulls: ReadonlyMap<number, IAutoMoviePlanarPoint[]>,
  collector: IAutoMovieViolationAppendSink,
): void {
  const matrices: number[][] = environmentWorldMatrices(
    environment,
    (): null => null,
  );
  environment.openings.forEach(
    (opening: IAutoMovieBuiltOpening, index: number): void => {
      const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
      const hull: IAutoMoviePlanarPoint[] | undefined = hulls.get(index);
      const face: IAutoMovieBoundaryFace | undefined = faces.get(
        opening.boundary,
      );
      if (operation === undefined || hull === undefined || face === undefined)
        return;
      const inverse: IAutoMovieQuaternion = inverseOwner(
        face.rotation,
      );
      operation.panels.forEach(
        (panel: IAutoMovieMovablePanel, panelIndex: number): void => {
          const world: number[] =
            matrices[
              environment.elements.findIndex(
                (element: IAutoMovieBuiltElement): boolean =>
                  element.id === panel.element,
              )
            ]!;
          const corners: IAutoMovieVector3[] = [
            { x: 0, y: 0, z: 0 },
            { x: panel.width, y: 0, z: 0 },
            { x: panel.width, y: panel.height, z: 0 },
            { x: 0, y: panel.height, z: 0 },
          ];
          const planar: IAutoMoviePlanarPoint[] = corners.map(
            (corner: IAutoMovieVector3): IAutoMoviePlanarPoint => {
              const local: IAutoMovieVector3 =
                rotateVector(
                  inverse,
                  subtract(
                    transformPoint(world, corner),
                    face.origin,
                  ),
                );
              return { x: local.x, y: local.y };
            },
          );
          if (polygonInside(planar, hull) === false)
            collector.push(
              "range",
              `${root}.openings[${index}].operation.panels[${panelIndex}]`,
              `panel "${panel.id}" does not fit inside the void of opening "${opening.id}" when it rests closed`,
              { width: panel.width, height: panel.height },
            );
        },
      );
    },
  );
}
