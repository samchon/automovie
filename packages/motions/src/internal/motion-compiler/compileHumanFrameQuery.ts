import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";

import { measureHumanReferenceDistance } from "../reference-frames/measureHumanReferenceDistance";
import { prepareHumanOnTop } from "../reference-frames/prepareHumanOnTop";
import { prepareHumanReferenceBodyHit } from "../reference-frames/prepareHumanReferenceBodyHit";
import { prepareHumanReferenceFace } from "../reference-frames/prepareHumanReferenceFace";
import { prepareHumanReferenceLevel } from "../reference-frames/prepareHumanReferenceLevel";
import { prepareReferenceBoardBindings } from "../reference-frames/prepareReferenceBoardBindings";
import { prepareReferenceBoardEdge } from "../reference-frames/prepareReferenceBoardEdge";
import { prepareRelativeReferenceFrame } from "../reference-frames/prepareRelativeReferenceFrame";
import { readHumanFrameBar } from "../reference-frames/readHumanFrameBar";
import { readHumanFrameBeyond } from "../reference-frames/readHumanFrameBeyond";
import { readHumanFrameDoorway } from "../reference-frames/readHumanFrameDoorway";
import { readHumanFrameWall } from "../reference-frames/readHumanFrameWall";
import { readHumanPropReferenceConditions } from "../reference-frames/readHumanPropReferenceConditions";
import { resolveHumanReferenceTarget } from "../reference-frames/resolveHumanReferenceTarget";
import { scaleHumanReferenceArmOffset } from "../reference-frames/scaleHumanReferenceArmOffset";

/** Bind the board once and sample at the declared action-local instant. */
function sampleBinding(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFrame.IBindingProps,
): IAutoMovieMotionHumanFrame.IBindingResult {
  return prepareReferenceBoardBindings(context, props)(props.time);
}

const services = {
  target: resolveHumanReferenceTarget,
  distance: measureHumanReferenceDistance,
  armOffset: scaleHumanReferenceArmOffset,
  affords: readHumanPropReferenceConditions,
  level: prepareHumanReferenceLevel,
  face: prepareHumanReferenceFace,
  relative: prepareRelativeReferenceFrame,
  hit: prepareHumanReferenceBodyHit,
  doorway: readHumanFrameDoorway,
  onTop: prepareHumanOnTop,
  bindings: prepareReferenceBoardBindings,
  boardEdge: prepareReferenceBoardEdge,
  bar: readHumanFrameBar,
  wall: readHumanFrameWall,
  beyond: readHumanFrameBeyond,
  binding: sampleBinding,
};

type Inputs = IAutoMovieMotionHumanFrame.IInputs;
type Outputs = IAutoMovieMotionHumanFrame.IOutputs;
type Readers = {
  [K in keyof Inputs]: (context: IAutoMovieMotionHumanActionContext, ...args: Inputs[K]) => Outputs[K];
};

/** Select the service at compile time and bind live dependencies per occurrence. */
export function compileHumanFrameQuery<K extends keyof Inputs>(
  query: IAutoMovieMotionHumanFrame.IQuery<K>,
): (context: IAutoMovieMotionHumanActionContext) => Outputs[K] {
  const readers: Readers = services;
  const reader: Readers[K] = readers[query.type];
  const args: Inputs[K] = query.args;
  return (context: IAutoMovieMotionHumanActionContext): Outputs[K] =>
    reader(context, ...args);
}
