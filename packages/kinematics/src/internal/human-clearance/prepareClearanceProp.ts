import {
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryTransform as Transform,
  type AutoMovieGeometryPhysicsGjkTypes as Gjk,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieCompilerModel as Model,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { withoutValue } from "../query-answer/withoutValue";
import type { IClearanceBody } from "./IClearanceBody";
import type { IClearanceContext } from "./IClearanceContext";
import type { IClearanceEnvelope } from "./IClearanceEnvelope";
import { bindPropSolids } from "./bindPropSolids";

/** Bind the complete assembly. A site on one link cannot stand for the other parts. */
export function prepareClearanceProp(
  reader: Reader,
  prop: IClearanceContext["snapshot"]["props"][number],
  { snapshot, request }: IClearanceContext,
): IAutoMovieResult<IClearanceBody, IAutoMovieCompilerFinding, null> {
  const { subject, id } = prop;
  if (!subject || prop.soft || prop.softSpan || prop.tethers?.length)
    return motionFailure("motion.clearance", "service", id, "a rigid or articulated collision model",
      "The obstacle has no model or includes deformable spans.");
  const source: Model.ISource = subject.type === "reference"
    ? { target: subject.target, id: subject.id, scope: subject.scope }
    : {
        target: subject.type,
        id: subject.id,
        scope: [
          ...(snapshot.selection.scope ?? []),
          { type: "performance", id: snapshot.selection.id },
          { type: "prop", id },
        ],
      };
  const compiled: ReturnType<Model["compile"]> = request.model.compile(source);
  if (!compiled.success) return withoutValue(compiled);
  const rest = request.model.product(compiled.value, { type: "solids" });
  if (!rest.success) return withoutValue(rest);
  const solids: IAutoMoviePhysicalShape[] = [];
  for (const part of compiled.value.model.parts) {
    if (!Object.hasOwn(rest.value, part.id) || !rest.value[part.id]!.length)
      return motionFailure("motion.clearance", "service", part.id,
        "collision shapes on every part", "The obstacle " + id + " includes an uncovered part.");
    solids.push(...rest.value[part.id]!);
  }
  if (!solids.length || compiled.value.model.spans.length)
    return motionFailure("motion.clearance", "service", id, "nonempty rigid parts",
      "An empty or deforming obstacle has no rigid distance bound.");

  const drives: Set<string> = new Set(
    prop.tracks?.map((track) => track.articulation),
  );
  const times: number[] = [];
  for (const action of snapshot.timing.humans ??
    []) for (
    const part of
    action.parts
  ) {
    if (part.type !== "drive" || part.props.prop !== id) continue;
    drives.add(part.props.articulation);
    for (const anchor of action.row.instants) times.push(anchor.filmSecond);
  }
  if (prop.fixed && !drives.size) {
    const world: IAutoMovieTransform = Transform.of(
      prop.frame.position,
      prop.frame.rotation,
    );
    const fixed: readonly Gjk.ISolid[] = solids.map((shape) =>
      Geometry.modelSolidCore(shape, world),
    );
    return {
      success: true,
      value: { id, times, speed: () => 0, read: () => fixed },
    };
  }
  const envelope: IClearanceEnvelope | null = MotionEnvelope.of(reader);
  const prepared: ReturnType<Model["prepare"]> = request.model.prepare(
    compiled.value,
    { tables: ["solids"], sites: [] },
  );
  if (!prepared.success) return withoutValue(prepared);
  const model: IAutoMovieModelReader = prepared.value;
  for (const joint of drives)
    if (
      !model.joints.some((candidate) => candidate.id === joint && candidate.axes.length === 1)
    )
      return motionFailure("motion.clearance", "reference", joint, "a driven single-axis joint",
        "The obstacle cannot resolve the declared travel.");
  return {
    success: true,
    value: {
      id,
      times,
      speed(start, end) {
        return envelope?.propSpeed?.(id, start, end) ?? null;
      },
      read: bindPropSolids(reader, id, drives, solids, (state) => {
        const posed = model.read({ type: "solids", state });
        return posed.success ? posed.value.solids : null;
      }),
    },
  };
}
