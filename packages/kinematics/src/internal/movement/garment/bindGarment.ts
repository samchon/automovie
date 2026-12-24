import type {
  IAutoMovieMotionMovementClothClosure as Closure,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionMovementClothDressing as Dressing,
  IAutoMovieCompilerModel,
  IAutoMovieConstraintError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionError,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { retainedPropsOf } from "../../performance/retainedProps";
import { movementFinding } from "../movementFinding";
import { routeIndex } from "../routeIndex";
import type { IGarmentKey } from "./IGarmentKey";
import { closeGarment } from "./closeGarment";
import { dressGarment } from "./dressGarment";
import { playBranch } from "./playBranch";

/**
 * Keep the staged material's native clock, inserting the authored events before checking contacts.
 *
 * @param complete The whole performance, which shows the worked garment.
 */
export function bindGarment(
  model: Pick<IAutoMovieCompilerModel, "product">,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<Closure | Dressing>,
  reader: Reader,
  complete: () => Reader | undefined = () => reader,
): IAutoMovieMotionMovementOutput["value"] {
  function fail(
    axis: string,
    value: unknown,
    reason: string,
  ): IAutoMovieMotionMovementOutput["value"] {
    return {
      success: false,
      value: null,
      errors: [movementFinding(occurrence, axis, value, reason)],
    };
  }
  const subject = movement.type === "clothClosure"
    ? movement.garment
    : movement.item;
  const props = retainedPropsOf(reader);
  const soft = props?.declarations.find((prop) => prop.id === subject)?.soft;
  const material = props?.materials?.get(subject);
  const input = material?.input;
  const cloth = soft?.type === "clothFollow" ? soft.cloth : soft;
  if (!cloth || (cloth.type !== "indexed-cloth" && cloth.type !== "layer"))
    return fail("garment", subject, "Select a staged garment with indexed particles.");
  let topology: IAutoMovieGarmentTopology;
  let closures: readonly IAutoMovieGarmentClosure[] = [];
  if ("type" in movement.topology) {
    const { dressing, layer } = movement.topology;
    if (dressing.type !== "reference" || (cloth.type === "layer" &&
        (cloth.layer !== layer || cloth.dressing.id !== dressing.id)))
      return fail("topology", layer, "Select the staged layer by its named dressing.");
    const result = model.product(
      { target: "dressing", id: dressing.id, scope: dressing.scope },
      { type: "layers" },
    );
    if (!result.success) return { success: false, value: null, errors: result.errors.map((
      cause,
    ) =>
      movementFinding(occurrence, "topology", cause.value, cause.reason, "parameter", cause)) };
    const cut = result.value.find((row) => row.id === layer)?.cut;
    if (!cut?.topology) return fail("topology", layer, "Select a sewn layer.");
    topology = cut.topology;
    closures = cut.closures;
  } else topology = movement.topology;
  if (!topology.masses.length || topology.flat.length !== topology.particles.length ||
      topology.flat.length !== topology.panels.length || topology.indices.length % 3 ||
      topology.masses.some((mass) => mass <= 0) ||
      topology.particles.some((index) => index < 0 || index >= topology.masses.length) ||
      topology.indices.some((index) => index < 0 || index >= topology.flat.length))
    return fail("topology", subject, "Supply a sewn chart with complete physical rows and positive particle masses.");
  const indexed = input?.domain ?? cloth;
  if (indexed.type === "indexed-cloth" && (indexed.mass.length !== topology.masses.length ||
      indexed.mass.some((mass, i) => topology.masses[i] !== mass) ||
      indexed.indices.length !== topology.indices.length ||
      indexed.indices.some((particle, i) => topology.particles[topology.indices[i]!] !== particle)))
    return fail("topology", subject, "Match the staged particles, masses and triangles to the declared cut.");
  const { start, end } = reader.interval;
  const { fixedStepDuration: dt, maxSteps } = cloth.solver;
  const stepAt = input
    ? Soft.prepareSoftBodyStepAt(input.domain)
    : (time: number) => Math.floor(time / dt);
  const last: number = stepAt(end);
  if (
    start !== 0 ||
    dt <= 0 ||
    last > maxSteps ||
    (input &&
    last >= input.boundaries.length)
  )
    return fail("garment", subject, "Supply the complete material clock from film zero.");
  const times: Set<number> = new Set([end]);
  for (let i: number = 0; i <= last; ++i) times.add(Math.min(end, i * dt));
  const spans = movement.type === "clothClosure"
    ? movement.strokes
    : [...movement.supports, ...movement.passages];
  for (const span of spans) {
    if (span.start < start || span.start >= span.end || span.end > end)
      return fail("interval", span.start, "Place each interval inside the material history.");
    times.add(span.start);
    times.add(span.end);
    if ("time" in span) {
      if (span.time <= span.start || span.time >= span.end)
        return fail("passages", span.time, "Cross inside the passage.");
      times.add(span.time);
    }
  }
  const cuts: boolean = !!input?.worn?.cuts?.length;
  const keys: IGarmentKey[] = [];
  for (const time of [...times].sort((a, b) => a - b)) {
    const result = reader.soft(subject, { filmSecond: time });
    if (!result.success) return result;
    // The particles that a cut made come after those of the sewn cloth.
    if (
      cuts ? result.value.length < 3 * topology.masses.length : result.value.length !== 3 * topology.masses.length
    )
      return fail("garment", subject, "The material history must retain every physical particle in cut order.");
    keys.push({ time, step: stepAt(time), positions: result.value });
  }
  const solved = movement.type === "clothClosure"
    ? closeGarment(reader, movement, topology, closures, keys, material)
    : dressGarment(
        reader,
        movement,
        topology,
        keys,
        soft?.type === "clothFollow" ? soft.wearer : undefined,
      );
  if (!solved.success) return refuse(solved.errors);
  const played = playBranch(complete() ?? reader, subject, solved.value);
  if (!played.success) return refuse(played.errors);
  return {
    success: true,
    value: {
      bodies: [],
      cloth: show(solved.value.keys),
      performance: played.value,
    },
  };

  function refuse(
    errors: readonly (IAutoMovieConstraintError | IAutoMovieMotionError)[],
  ): IAutoMovieMotionMovementOutput["value"] {
    return {
      success: false,
      value: null,
      errors: errors.map((error) =>
        error.domain === "motion"
          ? {
              ...movementFinding(occurrence, error.axis, error.value, error.reason, error.kind),
              expected: error.expected,
              fix: error.fix,
              location: error.location,
            }
          : {
              ...error,
              segments: [...occurrence.path, error.path],
              sources: [],
              iterations: occurrence.iterations,
            },
      ),
    };
  }
}

/** Read the last of a garment's keys at or before each film second. */
function show(
  frames: readonly IGarmentKey[],
): (
  time: number,
) => IAutoMovieMotionMoved.ICloth {
  return (time) => {
    const key = frames[routeIndex(frames, time, (row) => row.time)]!;
    return { step: key.step, positions: [...key.positions] };
  };
}
