import type {
  IAutoMovieModelReader,
  IAutoMovieModelSweepRequest,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IAutoMovieGeometryModelSweep } from "../../model/IAutoMovieGeometryModelSweep";
import { sweepEnclosure } from "../model-sweep/sweepEnclosure";
import { sweepPieces } from "../model-sweep/sweepPieces";
import type { IModelPose } from "./IModelPose";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { admitModelSolid } from "./admitModelSolid";
import type { modelState } from "./modelState";
import type { poseModel } from "./poseModel";
import { posedPartSolids } from "./posedPartSolids";
import type { prepareModelCores } from "./prepareModelCores";
import type { prepareSweepSpace } from "./prepareSweepSpace";

/** Bind the reader's model and the current question's findings without exposing either. */
export function modelSweepGeometry(
  record: IModelRecord, cores: ReturnType<typeof prepareModelCores>, request: IAutoMovieModelSweepRequest,
  state: ReturnType<typeof modelState>, pose: ReturnType<typeof poseModel>, issues: ModelIssues,
  prepareSpace?: () => ReturnType<typeof prepareSweepSpace>,
): IAutoMovieGeometryModelSweep {
  const producer: string = "model.sweep";
  const start: IAutoMovieModelReader.IState = resolve("start");
  const end: IAutoMovieModelReader.IState = resolve("end");
  const admitted = request.obstacles.map((shape, index) => issues.attempt(producer, ["obstacles", index], () => {
    const solid: IAutoMoviePhysicalShape = admitModelSolid(shape);
    return { box: sweepEnclosure(solid), solid };
  }));
  let obstacles = admitted;
  const space = admitted.some(Boolean) && prepareSpace?.();
  if (space) {
    const shifted = admitted.map((item) => {
      const solid = item && space.obstacle(item.solid);
      return solid && { box: { ...item!.box, transform: solid.transform }, solid };
    });
    if (admitted.every((item, i) => !item || shifted[i])) {
      obstacles = shifted;
      ({ record, pose, cores } = space);
    }
  }
  return {
    parts: record.model.parts,
    joints: record.joints,
    links: record.links,
    forms: record.forms ?? [],
    drives: Object.keys(record.drives ?? {}),
    solids: record.solids,
    start,
    end,
    pieces: () => sweepPieces(record, start, end, state),
    obstacles,
    pose: (coordinates) => {
      const posed: IModelPose = pose(coordinates);
      return {
        joint: posed.joint,
        shapes: (index) => posedPartSolids(record, posed, index, issues),
        cores: (index) => cores(
          index,
          posed.part ? posed.part(index) : posed.parts[index]!,
          posed.solids(index, issues),
        ),
      };
    },
    tell: (kind, segments, reason, part) => issues.tell(producer, kind, segments, reason, part),
  };

  function resolve(key: "start" | "end"): IAutoMovieModelReader.IState {
    return state(request[key], (segments, reason, value) =>
      issues.tell(producer, "range", [key, ...segments], reason, value),
    );
  }
}
