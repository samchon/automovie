import type {
  IAutoMovieModelShapeOval,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { facing } from "../../rigid-transforms/transform/facing";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelMember } from "../IModelMember";
import { reuseModelForm } from "../reuseModelForm";
import { stateModelStation } from "../stateModelStation";
import { formModelOval } from "./formModelOval";
import type { IModelRun } from "./IModelRun";
import { readModelRun } from "./readModelRun";
import type { IModelOvalSize } from "./IModelOvalSize";
import { sizeModelOval } from "./sizeModelOval";
import { stationModelOval } from "./stationModelOval";

/**
 * Builds an `oval`.
 *
 * Its length and middle are those of MuJoCo's geometry between two points
 * (`mjCGeom::Compile`, `src/user/user_objects.cc`), and its X is the model's
 * made square to it by {@link facing}.
 */
export const MODEL_OVAL_SERVICE: IModelLaidService<IAutoMovieModelShapeOval> = {
  reads: (shape: IAutoMovieModelShapeOval): IModelLaidService.IReads => ({
    anchors: [shape.from, shape.to],
  }),
  lay: (
    context: IModelContext,
    _: IModelMember,
    shape: IAutoMovieModelShapeOval,
  ): IModelLaidService.ILaid => {
    const size: IModelOvalSize = sizeModelOval(shape);
    const lateral: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const run: IModelRun = readModelRun(context, shape, lateral);
    const frame: IAutoMovieTransform = facing(
      run.middle,
      subtract(run.to, run.from),
      lateral,
    );
    return {
      form: reuseModelForm(
        context,
        "oval",
        { shape, size, length: run.length },
        () => ({
          solids: [formModelOval(shape, size, run.length)],
          drawn: null,
          surface: null,
          run: run.length,
          station: stateModelStation("at", (at) =>
            stationModelOval(size, run.length, at),
          ),
          nested: null,
        }),
      ),
      frame: { position: frame.translation, rotation: frame.rotation },
    };
  },
};
