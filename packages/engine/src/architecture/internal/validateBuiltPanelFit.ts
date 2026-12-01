import {
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieMovablePanel,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { builtEnvironmentWorldMatrices } from "./builtEnvironmentWorldMatrices";
import { polygonInside } from "./polygonInside";

/*
 * Refuse a closed leaf that does not fit the void it fills.
 *
 * The leaf is measured where it actually rests, every member at zero travel,
 * projected into the host boundary's own frame, so a leaf and a void authored
 * in unrelated coordinates disagree here instead of at render time. Nothing is
 * said about a leaf smaller than its void: two leaves sharing one opening, or a
 * sash inside a frame, are ordinary designs, while a leaf larger than its own
 * hole is not a design at all.
 *
 * Only the two in-plane coordinates are compared. How far the leaf sits in
 * front of or behind the face is a design freedom, not an error: a leaf in a
 * rebate, a storm sash outside the frame, and a surface-mounted sliding leaf
 * all rest off the face's own plane on purpose.
 *
 * Containment is the same test a void gets against its face, so a leaf that
 * spans the notch of a concave void is refused even though each of its corners
 * is inside. The leaf is the `width` by `height` rectangle in its element's
 * local XY plane from the element origin. An opening without an operation, a
 * usable hull or a usable host face is skipped, because those defects are
 * reported on their own paths. Findings are pushed at each refused panel's
 * path.
 * Parameter environment: Building already free of validation errors.
 * Parameter root: Violation path of the building record, `$input`.
 * Parameter faces: Usable boundary faces by boundary id.
 * Parameter hulls: Usable opening void hulls by opening index.
 * Parameter collector: Sink that receives the violations.
 */
export function validateBuiltPanelFit(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  faces: ReadonlyMap<string, IAutoMovieBoundaryFace>,
  hulls: ReadonlyMap<number, IAutoMoviePlanarPoint[]>,
  collector: IAutoMovieViolationAppendSink,
): void {
  const matrices: Map<string, number[]> = builtEnvironmentWorldMatrices(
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
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        face.rotation,
      );
      operation.panels.forEach(
        (panel: IAutoMovieMovablePanel, panelIndex: number): void => {
          const world: number[] = matrices.get(panel.element)!;
          const corners: IAutoMovieVector3[] = [
            { x: 0, y: 0, z: 0 },
            { x: panel.width, y: 0, z: 0 },
            { x: panel.width, y: panel.height, z: 0 },
            { x: 0, y: panel.height, z: 0 },
          ];
          const planar: IAutoMoviePlanarPoint[] = corners.map(
            (corner: IAutoMovieVector3): IAutoMoviePlanarPoint => {
              const local: IAutoMovieVector3 =
                AutoMovieEngineQuaternion.rotateVector(
                  inverse,
                  AutoMovieEngineVector3.subtract(
                    AutoMovieEngineMatrix4.transformPoint(world, corner),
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
