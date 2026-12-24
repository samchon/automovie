import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";
import { prepareLines } from "../model-lines/prepareLines";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { prepareAxisAngle } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";

export function poseModel(
  record: IModelRecord,
): (
  state: IAutoMovieModelReader.IState,
) => ILinePose {
  const model = record.model;
  const lines = model.spans.length
    ? prepareLines(model.spans, model.parts, model.affordances)
    : undefined;
  const atRest: ILinePose = {
    parts: model.parts,
    affordances: model.affordances,
    span: lines ? lines((part) => part, (site) => site).span : missing,
  };
  const rest: Map<string, IAutoMovieTransform> = new Map();
  const steps = record.joints.map((joint) => {
    const frame: IAutoMovieTransform = joint.parent
      ? compose(rest.get(joint.parent)!, joint.rest)
      : joint.rest;
    rest.set(joint.id, frame);
    const turns = joint.axes.map((axis) => prepareAxisAngle(axis.direction));
    return { joint, frame, inverse: invertFrame(frame), turns };
  });
  return (state: IAutoMovieModelReader.IState): ILinePose => {
    const deltas: Map<string, IAutoMovieTransform> = new Map();
    for (const { joint, frame, inverse, turns } of steps) {
      const parent = joint.parent && deltas.get(joint.parent);
      let value: IAutoMovieTransform | undefined;
      for (const [i, axis] of joint.axes.entries()) {
        const coordinate: number = state[joint.id]![i]!;
        if (!coordinate) continue;
        value ??= parent ? compose(parent, frame) : frame;
        const offset: IAutoMovieTransform = identity();
        if (axis.unit === "deg") offset.rotation = turns[i]!(coordinate);
        else offset.translation = scale(axis.direction, coordinate);
        value = compose(value, offset);
      }
      if (value) deltas.set(joint.id, compose(value, inverse));
      else if (parent) deltas.set(joint.id, parent);
    }
    if (!deltas.size) return atRest;
    if (lines) return lines(movePart, moveBase, moveSite);
    let parts: IAutoMovieModelPart[] | undefined;
    let affordances: IAutoMovieAffordance[] | undefined;
    return {
      get parts(): IAutoMovieModelPart[] {
        parts ??= model.parts.map(movePart);
        return parts;
      },
      get affordances(): IAutoMovieAffordance[] {
        affordances ??= model.affordances.map(moveSite);
        return affordances;
      },
      span: missing,
    };

    function movePart(part: IAutoMovieModelPart): IAutoMovieModelPart {
      const delta: IAutoMovieTransform | undefined = deltas.get(
        record.links[part.id]!,
      );
      return delta
        ? { ...part, transform: compose(delta, part.transform ?? identity()) }
        : part;
    }

    function moveSite(site: IAutoMovieAffordance): IAutoMovieAffordance {
      const delta = deltas.get(site.id);
      return delta
        ? { ...site, frame: compose(delta, site.frame) }
        : moveBase(site);
    }

    function moveBase(site: IAutoMovieAffordance): IAutoMovieAffordance {
      const delta = site.rides && deltas.get(site.rides);
      return delta ? { ...site, frame: compose(delta, site.frame) } : site;
    }
  };

  function missing(): never {
    throw new RangeError(`Model ${model.id} has no lines`);
  }
}
