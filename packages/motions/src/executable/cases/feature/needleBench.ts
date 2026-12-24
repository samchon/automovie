import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { captureBody } from "../captureBody";
import { requireValue } from "../requireValue";
import { takeValue } from "../takeValue";

/** The knitting bench is 15 cm below the performer's hanging elbow. */
export function needleBench(model: IAutoMovieModelDeclaration) {
  const compiler = new AutoMovieCompiler();
  try {
    const actor = captureBody("m-average", model.location);
    const height = takeValue(compiler.model.product(actor, { type: "bodyMeasure", name: "shoulderHeight" }));
    const arm = takeValue(compiler.model.product(actor, { type: "bodyMeasure", name: "upperArm" }));
    const elbow = height - arm;
    const needle = (id: string, x: number) => AutoMovieMotionHumanObject.prop({
      id, location: model.location, subject: model,
      frame: { position: { x, y: elbow - 0.15, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
    });
    return { elbow, needle };
  } finally {
    compiler.close();
  }
}

/** Only the two-tip task needs the working frame of the needle. */
export namespace needleBench {
  export function tip(model: IAutoMovieModelDeclaration) {
    const compiler = new AutoMovieCompiler();
    try {
      const reader = takeValue(compiler.model.prepare(model, { tables: ["site"], sites: ["tip"] }));
      return requireValue(reader.read({
        type: "site", id: "tip", state: {}, placement: AutoMovieGeometryTransform.identity(),
      })).frame.rotation;
    } finally {
      compiler.close();
    }
  }
}
