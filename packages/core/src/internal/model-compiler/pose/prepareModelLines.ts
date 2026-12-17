import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareDependencyPlan } from "../../dependency/prepareDependencyPlan";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { holdModelLine } from "../properties/holdModelLine";
import { createModelBar, type IModelBar } from "../shapes/createModelBar";
import { spanModelLine } from "../spanModelLine";
import { frameOfPart } from "./frameOfPart";

/** Lays a model's lines again between ends that moved, in place. */
export type ModelLineLayer = <Contact extends IAutoMovieAffordance>(
  parts: IAutoMovieModelPart[],
  affordances: Contact[],
) => ReadonlyMap<string, IAutoMovieCompiledModelPose.ILine>;

/**
 * Prepare a compiled model's lines: each after the lines its ends stand on.
 *
 * Laying them replaces the parts that draw them and the sites that hold them,
 * and throws what a line cannot do, as `createModelBar` and `holdModelLine` do.
 */
export function prepareModelLines(
  model: Pick<IAutoMovieCompiledModel, "parts" | "affordances" | "spans">,
): ModelLineLayer {
  const { spans } = model;
  const slots: Map<string, number> = new Map(
    model.parts.map(({ id }, i): [string, number] => [id, i]),
  );
  const contacts: Map<string, number> = new Map(
    model.affordances.map(({ id }, i): [string, number] => [id, i]),
  );
  const order: readonly number[] = sort(spans);
  return (parts, affordances) => {
    const states: Map<string, IAutoMovieCompiledModelPose.ILine> = new Map();
    const held: Map<string, IAutoMovieVector3> = new Map();
    for (const i of order) {
      const { id, from, to, length } = spans[i]!;
      const ends = spanModelLine(locate(from), locate(to), [
        from.overhang ?? 0,
        to.overhang ?? 0,
      ]);
      const bar: IModelBar = createModelBar(...ends);
      const slot: number = slots.get(id)!;
      const part: IAutoMovieModelPart = parts[slot]!;
      const { geometry } = part;
      if (
        geometry.type !== "primitive" ||
        geometry.shape.type !== "cylinder"
      )
        throw new Error(`"${id}" is drawn by no cylinder`);
      parts[slot] = {
        ...part,
        geometry: {
          ...geometry,
          shape: { ...geometry.shape, height: bar.length },
        },
        transform: {
          translation: bar.frame.position,
          rotation: bar.frame.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
      };
      states.set(id, {
        from: ends[0],
        to: ends[1],
        length: bar.length,
        slack: length !== null && bar.length < length,
      });
      for (const end of [from, to])
        if (end.type === "affordance" && end.overhang !== undefined) {
          const site: number = contacts.get(end.affordance)!;
          affordances[site] = holdModelLine(
            affordances[site]!,
            {
              along: rotateVector(bar.frame.rotation, UP),
              length: bar.length,
              overhang: end.overhang,
            },
            held,
          );
        }
    }
    return states;

    function locate(end: IAutoMovieCompiledModel.ILineEnd): IAutoMovieVector3 {
      if (end.type === "affordance")
        return affordances[contacts.get(end.affordance)!]!.frame.translation;
      return end.part === null
        ? end.at
        : prepareCompose(frameOfPart(parts[slots.get(end.part)!]!))({
            position: end.at,
            rotation: MODEL_ORIGIN.rotation,
          }).position;
    }
  };
}

/** The lines' places, each after those its ends stand on. */
function sort(
  spans: readonly IAutoMovieCompiledModel.ILine[],
): readonly number[] {
  const places: Map<string, number> = new Map(
    spans.map(({ id }, i): [string, number] => [id, i]),
  );
  const rows: number[][] = spans.map(({ from, to }): number[] => [
    ...new Set(
      [from, to].flatMap((end): number[] => {
        const place: number | undefined =
          end.type === "part" && end.part !== null
            ? places.get(end.part)
            : undefined;
        return place === undefined ? [] : [place];
      }),
    ),
  ]);
  const plan = prepareDependencyPlan(rows, "declaration");
  const order = plan.success
    ? plan.value.select(spans.map((_, i): number => i))
    : plan;
  if (!order.success)
    throw new Error("the model's lines stand on one another in a circle");
  return order.value;
}
