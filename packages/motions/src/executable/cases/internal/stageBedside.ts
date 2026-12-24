import { AutoMovieArchetypeBed } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { captureBody } from "../captureBody";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import { requireValue } from "../requireValue";
import { takeValue } from "../takeValue";

/**
 * A single bed, its head toward -Z and its middle 0.8 m along +X, and a person
 * with the back to it, their ankles over one of its long edges: `rightSide`, at -X,
 * when no edge is named.
 */
export function stageBedside(props: {
  model: Omit<AutoMovieArchetypeBed.IFramedBedParams, "kind">;
  seed?: number;
  performer: IMotionFeatureCase.IPerformer;
  edge?: "leftSide" | "rightSide";
}): { performer: IMotionFeatureCase.IPerformer; bed: IAutoMovieMotionPerformance.IProp } {
  const { model, performer, seed, edge: side = "rightSide" } = props;
  const subject = AutoMovieArchetypeBed.create({ ...model, kind: "single" }, seed);
  const bed = AutoMovieMotionHumanObject.prop({
    id: "bed", location: model.location, subject,
    frame: { position: { x: 0.8, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
  const compiler = new AutoMovieCompiler();
  try {
    const reader = takeValue(compiler.model.prepare(subject, { tables: ["site"], sites: [side] }));
    const edge = requireValue(reader.read({
      type: "site", id: side, state: {},
      placement: AutoMovieGeometryTransform.of(bed.frame.position, bed.frame.rotation),
    })).frame;
    const body = captureBody(performer.body, model.location);
    const ankle = takeValue(compiler.model.product(body, { type: "bodyMeasure", name: "ankleHeight" }));
    const outward = AutoMovieGeometryQuaternion.rotateVector(edge.rotation, { x: 0, y: 0, z: 1 });
    const entry = AutoMovieGeometryTransform.compose(edge, AutoMovieGeometryTransform.of(
      { x: 0, y: 0, z: ankle }, AutoMovieGeometryQuaternion.identity(),
    )).translation;
    return {
      performer: {
        ...performer, at: { ...entry, y: 0 }, yaw: AutoMovieGeometryVector3.heading(outward),
      },
      bed,
    };
  } finally {
    compiler.close();
  }
}
