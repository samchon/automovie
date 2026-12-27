import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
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
    ? prepareLines(
        model.spans,
        model.parts,
        model.affordances,
        record.linePaths,
      )
    : undefined;
  const restLines: ILinePose | undefined = lines?.(
    (part) => part,
    (site) => site,
  );
  const atRest: ILinePose = {
    parts: model.parts,
    affordances: model.affordances,
    span: restLines?.span ?? missing,
    warnings: restLines?.warnings,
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
  const order: Map<string, number> = new Map(
    steps.map(({ joint }, k) => [joint.id, k]),
  );
  return (state: IAutoMovieModelReader.IState): ILinePose => {
    if (
      !record.joints.some(({ id, axes }) => axes.some((_, i) => state[id]![i]))
    )
      return atRest;
    /** How far each joint has moved from rest, solved with the joints above it when first asked. */
    const deltas: (IAutoMovieTransform | null | undefined)[] = [];
    if (lines) return lines(movePart, moveBase, moveSite);
    let parts: IAutoMovieModelPart[] | undefined;
    let affordances: IAutoMovieModelPlace[] | undefined;
    return {
      part: (index) => parts?.[index] ?? movePart(model.parts[index]!),
      site: (index) => affordances?.[index] ?? moveSite(model.affordances[index]!),
      get parts(): IAutoMovieModelPart[] {
        parts ??= model.parts.map(movePart);
        return parts;
      },
      get affordances(): IAutoMovieModelPlace[] {
        affordances ??= model.affordances.map(moveSite);
        return affordances;
      },
      span: missing,
    };

    function deltaOf(
      id: string | null | undefined,
    ): IAutoMovieTransform | null {
      const k: number | undefined = id === null || id === undefined
        ? undefined
        : order.get(id);
      if (k === undefined) return null;
      const known: IAutoMovieTransform | null | undefined = deltas[k];
      if (known !== undefined) return known;
      const { joint, frame, inverse, turns } = steps[k]!;
      const parent: IAutoMovieTransform | null = deltaOf(joint.parent);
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
      const delta: IAutoMovieTransform | null = value
        ? compose(value, inverse)
        : parent;
      deltas[k] = delta;
      return delta;
    }

    function movePart(part: IAutoMovieModelPart): IAutoMovieModelPart {
      const delta: IAutoMovieTransform | null = deltaOf(record.links[part.id]);
      return delta
        ? { ...part, transform: compose(delta, part.transform ?? identity()) }
        : part;
    }

    function moveSite(site: IAutoMovieModelPlace): IAutoMovieModelPlace {
      const delta = deltaOf(site.id);
      return delta
        ? { ...site, frame: compose(delta, site.frame) }
        : moveBase(site);
    }

    function moveBase(site: IAutoMovieModelPlace): IAutoMovieModelPlace {
      const delta = deltaOf(site.rides);
      return delta ? { ...site, frame: compose(delta, site.frame) } : site;
    }
  };

  function missing(): never {
    throw new RangeError(`Model ${model.id} has no lines`);
  }
}
