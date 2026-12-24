import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanPropFracture as Fracture,
  IAutoMovieCompiledModel,
  IAutoMovieCompilerRequest,
  IAutoMovieModelReader,
  IAutoMovieCompilerModel as Model,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { withoutValue } from "../query-answer/withoutValue";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { IRetainedProps } from "./retainedProps";

/**
 * Prepare breakable-model readers for props struck by a recorded `"hit"`
 * interaction so `reader.fracture(...)` evaluates deterministic splits without
 * touching the compiler after preparation.
 */
export function preparePropFracture(
  snapshot: IPerformanceSnapshot,
  interactions: readonly Reader.IInteraction[],
  request: Pick<IAutoMovieCompilerRequest, "model"> | undefined,
): IRetainedProps["fracture"] {
  if (!request) return undefined;
  let targets: Set<string> | undefined;
  for (let i = 0; i < interactions.length; ++i) {
    const row = interactions[i]!;
    if (row.kind === "hit" && row.target !== null) {
      targets ??= new Set();
      targets.add(row.target);
    }
  }
  if (!targets) return undefined;
  const breakable = new Map<string, {
    readonly prop: IPerformanceSnapshot["props"][number];
    readonly reader: IAutoMovieModelReader;
  }>();
  for (let i = 0; i < snapshot.props.length; ++i) {
    const prop = snapshot.props[i]!;
    if (!targets.has(prop.id) || !prop.subject) continue;
    const source: Model.ISource = prop.subject.type === "reference"
      ? {
          target: prop.subject.target,
          id: prop.subject.id,
          scope: prop.subject.scope,
        }
      : {
          target: prop.subject.type,
          id: prop.subject.id,
          scope: [
            ...(snapshot.selection.scope ?? []),
            { type: "performance", id: snapshot.selection.id },
            { type: "prop", id: prop.id },
          ],
        };
    const prepared = request.model.prepare(source, {
      tables: ["broken"],
      sites: [],
    });
    if (prepared.success)
      breakable.set(prop.id, { prop, reader: prepared.value });
  }
  if (!breakable.size) return undefined;
  const gravity = Gravity.down();
  return (fractureReq, hit, instant) => {
    const entry = breakable.get(fractureReq.subject);
    if (!entry) return motionFailure("motion.fracture", "service", fractureReq.subject,
      "a retained breakable model", "The struck subject lacks a retained fracture projection.");
    const broken = entry.reader.read({
      type: "broken",
      state: {},
      hit: fractureReq.budget,
    });
    if (!broken.success) return withoutValue(broken);
    const split = broken.value.split;
    if (!split) return { success: true, value: null };
    const baseFrame = entry.prop.frame;
    const dt = instant.filmSecond - hit.filmSecond;
    const halfDt2 = 0.5 * dt * dt;
    const worldVel = Q.rotateVector(baseFrame.rotation, split.velocity);
    const disp = {
      x: worldVel.x * dt + gravity.x * halfDt2,
      y: worldVel.y * dt + gravity.y * halfDt2,
      z: worldVel.z * dt + gravity.z * halfDt2,
    };
    const placed: Fracture.IPlaced<IAutoMovieCompiledModel>[] = [];
    if (split.remainder)
      placed.push({ fragment: null, model: split.remainder, frame: baseFrame });
    for (let i = 0; i < split.fragments.length; ++i) {
      const fragment = split.fragments[i]!;
      placed.push({
        fragment: fragment.id,
        model: fragment.model,
        frame: {
          position: V.add(baseFrame.position, disp),
          rotation: baseFrame.rotation,
        },
      });
    }
    return { success: true, value: placed };
  };
}
