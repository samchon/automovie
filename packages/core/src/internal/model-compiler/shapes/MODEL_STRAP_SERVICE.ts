import type {
  IAutoMovieModelShapeStrap,
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { distance } from "../../vectors/vector3/distance";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import type { IModelSolid } from "../IModelSolid";
import { reuseModelForm } from "../reuseModelForm";
import { placeModelAnchor } from "../placeModelAnchor";
import type { IModelBar } from "./IModelBar";
import { createModelBar } from "./createModelBar";
import { createModelRod } from "./createModelRod";
import { divideModelRoute } from "./divideModelRoute";
import { inflateModelOutline } from "./inflateModelOutline";
import type { IModelStrapRoute } from "./IModelStrapRoute";
import { routeModelStrap } from "./routeModelStrap";
import type { IModelPartSection } from "./IModelPartSection";
import { liftModelSectionPoint } from "./liftModelSectionPoint";
import { sectionModelPart } from "./sectionModelPart";

/**
 * Builds a `strap`: {@link routeModelStrap} round the part's cut a radius and the
 * gap away, in round bars of equal run.
 *
 * Its frame is the plane's.
 */
export const MODEL_STRAP_SERVICE: IModelLaidService<IAutoMovieModelShapeStrap> =
  {
    reads: (shape: IAutoMovieModelShapeStrap): IModelLaidService.IReads => ({
      parts: [shape.round],
      anchors: [shape.plane, shape.from, shape.to],
    }),
    lay: (
      context: IModelContext,
      _: IModelMember,
      shape: IAutoMovieModelShapeStrap,
    ): IModelLaidService.ILaid => {
      const { radius, gap = 0 } = shape;
      if (!(radius > 0 && radius < Infinity))
        throw new Error(`its radius of ${radius} is not a positive finite length`);
      if (!(gap >= 0 && gap < Infinity))
        throw new Error(`its gap of ${gap} is no length`);
      const cut: IModelPartSection = sectionModelPart(
        context,
        shape.round,
        shape.plane,
      );
      const input = {
        shape,
        outline: cut.outline,
        from: cut.point(placeModelAnchor(context, shape.from).position),
        to: cut.point(placeModelAnchor(context, shape.to).position),
        toward: cut.direction(shape.toward),
      };
      return {
        form: reuseModelForm(context, "strap", input, () => {
          const route: IModelStrapRoute = routeModelStrap(
            inflateModelOutline(input.outline, radius + gap),
            input.from,
            input.to,
            input.toward,
          );
          if (shape.loose === true && route.last === null)
            throw new Error(`it never touches "${shape.round}", so it has no loose end`);
          const way: readonly IAutoMovieProfilePoint[] =
            shape.loose === true
              ? route.points.slice(0, route.last! + 1)
              : route.points;
          const points: IAutoMovieVector3[] = way.map(liftModelSectionPoint);
          const runs: number[] = [0];
          for (let i: number = 1; i < points.length; ++i)
            runs.push(runs[i - 1]! + distance(points[i - 1]!, points[i]!));
          const ends: IAutoMovieVector3[] = divideModelRoute(
            points,
            runs,
            runs.at(-1)!,
            shape.segments,
          );
          return {
            solids: ends.slice(1).map((to: IAutoMovieVector3, i: number): IModelSolid => {
              const bar: IModelBar = createModelBar(ends[i]!, to);
              return createModelRod({ radius }, bar.length, bar.frame);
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
