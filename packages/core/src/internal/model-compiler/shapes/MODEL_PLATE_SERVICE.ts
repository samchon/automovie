import type {
  IAutoMovieModelShapePlate,
  IAutoMovieSweepFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import { normalizeSurfaceFrame } from "../../surface-placement/normalizeSurfaceFrame";
import { add } from "../../vectors/vector3/add";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import { reuseModelForm } from "../reuseModelForm";
import { createModelPrimitive } from "./createModelPrimitive";
import type { IModelRun } from "./IModelRun";
import { readModelRun } from "./readModelRun";

/**
 * Builds a `plate`.
 *
 * A box between two points, as MuJoCo `da8449a12f` gives one its `fromto`
 * (`mjCGeom::Compile`, `src/user/user_objects.cc`), in the frame `Plane.__init__`
 * of build123d `fce780c8c0` (`src/build123d/geometry.py`) makes of `z_dir` and
 * `x_dir`.
 */
export const MODEL_PLATE_SERVICE: IModelLaidService<IAutoMovieModelShapePlate> =
  {
    reads: (shape: IAutoMovieModelShapePlate): IModelLaidService.IReads => ({
      anchors: [shape.from, shape.to],
    }),
    lay: (
      context: IModelContext,
      _: IModelMember,
      shape: IAutoMovieModelShapePlate,
    ): IModelLaidService.ILaid => {
      const { width, thickness } = shape;
      const across: IAutoMovieVector3 = shape.across ?? { x: 1, y: 0, z: 0 };
      const run: IModelRun = readModelRun(context, shape, across);
      const { x, y, normal }: IAutoMovieSweepFrame = normalizeSurfaceFrame({
        origin: run.middle,
        normal: subtract(run.to, run.from),
        forward: across,
      });
      return {
        form: reuseModelForm(
          context,
          "plate",
          { shape, length: run.length },
          () => ({
            solids: [
              createModelPrimitive({
                type: "box",
                width,
                height: thickness,
                depth: run.length,
              }),
            ],
            drawn: null,
            surface: null,
            nested: null,
          }),
        ),
        frame: {
          position: add(
            run.middle,
            scale(y, (shape.lies === "above" ? thickness : -thickness) / 2),
          ),
          rotation: quaternionFromBasis(x, y, normal),
        },
      };
    },
  };
