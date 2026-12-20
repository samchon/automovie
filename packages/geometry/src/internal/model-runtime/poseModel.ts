import type {
  IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieModelReader, IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareAxisAngle } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";

export function poseModel(record: IModelRecord): (state: IAutoMovieModelReader.IState) => {
  parts: IAutoMovieModelPart[];
  affordances: IAutoMovieAffordance[];
} {
  const rest: Map<string, IAutoMovieTransform> = new Map();
  const steps = record.joints.map((joint) => {
    const frame: IAutoMovieTransform = joint.parent ? compose(rest.get(joint.parent)!, joint.rest) : joint.rest;
    rest.set(joint.id, frame);
    const turns = joint.axes.map((axis) => prepareAxisAngle(axis.direction));
    return { joint, frame, inverse: invertFrame(frame), turns };
  });
  return (state: IAutoMovieModelReader.IState) => {
    const deltas: Map<string, IAutoMovieTransform> = new Map();
    for (const { joint, frame, inverse, turns } of steps) {
      const parent = joint.parent && deltas.get(joint.parent);
      let value: IAutoMovieTransform = parent ? compose(parent, frame) : frame;
      for (const [i, axis] of joint.axes.entries()) {
        const coordinate: number = state[joint.id]![i]!;
        if (!coordinate) continue;
        const offset: IAutoMovieTransform = identity();
        if (axis.unit === "deg") offset.rotation = turns[i]!(coordinate);
        else offset.translation = scale(axis.direction, coordinate);
        value = compose(value, offset);
      }
      if (value !== frame) deltas.set(joint.id, compose(value, inverse));
    }
    if (!deltas.size) return { parts: record.model.parts, affordances: record.model.affordances };
    let parts: IAutoMovieModelPart[] | undefined;
    let affordances: IAutoMovieAffordance[] | undefined;
    return {
      get parts(): IAutoMovieModelPart[] {
        return parts ??= record.model.parts.map((part: IAutoMovieModelPart): IAutoMovieModelPart => {
          const delta = deltas.get(record.links[part.id]!);
          return delta ? { ...part, transform: compose(delta, part.transform ?? identity()) } : part;
        });
      },
      get affordances(): IAutoMovieAffordance[] {
        return affordances ??= record.model.affordances.map((site: IAutoMovieAffordance): IAutoMovieAffordance => {
          const delta = site.rides && deltas.get(site.rides);
          return delta ? { ...site, frame: compose(delta, site.frame) } : site;
        });
      },
    };
  };
}
