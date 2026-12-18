import type {
  IAutoMovieModelShapeDrape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import type { IModelSolid } from "../IModelSolid";
import { reuseModelForm } from "../reuseModelForm";
import type { IModelBar } from "./IModelBar";
import { createModelBar } from "./createModelBar";
import { createModelPrimitive } from "./createModelPrimitive";
import { divideModelRoute } from "./divideModelRoute";
import type { IModelDrapeRoute } from "./IModelDrapeRoute";
import { routeModelDrape } from "./routeModelDrape";
import type { IModelPartSection } from "./IModelPartSection";
import { liftModelSectionPoint } from "./liftModelSectionPoint";
import { sectionModelPart } from "./sectionModelPart";

/**
 * Builds a `drape`: boxes of equal run along {@link routeModelDrape} half the
 * thickness outside the part's cut.
 *
 * As `mjCComposite::AddCableBody` of MuJoCo `3.3.0` (commit `8de9b4e4e3`,
 * `src/user/user_composite.cc` lines 318-447) it lays one box along each edge.
 * Its frame is the plane's.
 */
export const MODEL_DRAPE_SERVICE: IModelLaidService<IAutoMovieModelShapeDrape> =
  {
    reads: (shape: IAutoMovieModelShapeDrape): IModelLaidService.IReads => ({
      parts: [shape.round],
      anchors: [shape.plane],
    }),
    lay: (
      context: IModelContext,
      _: IModelMember,
      shape: IAutoMovieModelShapeDrape,
    ): IModelLaidService.ILaid => {
      const { length, width, thickness, segments } = shape;
      if (!(thickness > 0 && thickness < Infinity))
        throw new Error(
          `its thickness of ${thickness} is not a positive finite length`,
        );
      const cut: IModelPartSection = sectionModelPart(
        context,
        shape.round,
        shape.plane,
      );
      const input = {
        shape,
        outline: cut.outline,
        out: cut.direction(shape.out),
        toward: cut.direction(shape.toward),
      };
      return {
        form: reuseModelForm(context, "drape", input, () => {
          const { points, counterclockwise }: IModelDrapeRoute = routeModelDrape(
            input.outline,
            thickness / 2,
            input.out,
            input.toward,
          );
          const round: number = points.at(-1)!.run;
          if (!(length > 0 && length <= round))
            throw new Error(
              `its length of ${length} does not lie within the ${round} m round "${shape.round}"`,
            );
          const ends: IAutoMovieVector3[] = divideModelRoute(
            points.map(liftModelSectionPoint),
            points.map((point): number => point.run),
            length,
            segments,
          );
          return {
            solids: ends.slice(1).map((to: IAutoMovieVector3, i: number): IModelSolid => {
              const from: IAutoMovieVector3 = ends[i]!;
              const bar: IModelBar = createModelBar(from, to);
              const x: IAutoMovieVector3 = {
                x: (to.x - from.x) / bar.length,
                y: 0,
                z: (to.z - from.z) / bar.length,
              };
              // Counterclockwise about +Y the part lies on the left.
              const side: 1 | -1 = counterclockwise ? 1 : -1;
              return createModelPrimitive(
                { type: "box", width: bar.length, height: thickness, depth: width },
                {
                  position: bar.frame.position,
                  rotation: quaternionFromBasis(
                    x,
                    { x: -side * x.z, y: 0, z: side * x.x },
                    { x: 0, y: -side, z: 0 },
                  ),
                },
              );
            }),
            drawn: null,
            surface: null,
            nested: null,
          };
        }),
        frame: cut.frame,
      };
    },
  };
