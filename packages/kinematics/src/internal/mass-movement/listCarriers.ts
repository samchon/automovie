import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IMovementSource } from "./IMovementSource";

/** A held relation can carry a delayed frame in a different phase of the same schedule. */
export function prepareCarriers(
  { staging, schedule }: Pick<IMovementSource, "staging" | "schedule">,
): (phase: number) => ReturnType<typeof listCarriers> {
  let held: ReturnType<typeof heldByPhaseOf> | undefined;
  const phases = new Map<number, ReturnType<typeof listCarriers>>();
  return (phase) => {
    const prior = phases.get(phase);
    if (prior) return prior;
    if (!schedule.phases[phase]!.relations.length) return [];
    if (held === undefined) held = heldByPhaseOf(staging, schedule);
    const result = listCarriers({ staging, schedule, phase }, held);
    phases.set(phase, result);
    return result;
  };
}

function heldByPhaseOf(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
): ReadonlyMap<number, readonly AutoMovieKinematicsHolderReading.IHeld[]> | null {
  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  let byPhase: Map<number, AutoMovieKinematicsHolderReading.IHeld[]> | null = null;
  if (held.success) {
    byPhase = new Map();
    for (let i: number = 0; i < held.value.length; ++i) {
      const one: AutoMovieKinematicsHolderReading.IHeld = held.value[i]!;
      const list = byPhase.get(one.phase);
      if (list !== undefined) list.push(one);
      else byPhase.set(one.phase, [one]);
    }
  }
  return byPhase;
}

/** List the relations of a phase that carry a body, each with the side that gives the place. */
export function listCarriers(
  { staging, schedule, phase }: Pick<IMovementSource, "staging" | "schedule" | "phase">,
  prepared?: ReturnType<typeof heldByPhaseOf>,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  const relations: Int32Array = schedule.phases[phase]!.relations;
  if (relations.length === 0) return [];
  const byPhase = prepared === undefined ? heldByPhaseOf(staging, schedule) : prepared;
  if (byPhase === null) return [];
  const here: readonly AutoMovieKinematicsHolderReading.IHeld[] =
    byPhase.get(phase) ?? [];
  if (here.length === 0) return [];
  const names = (frame: IAutoMovieResolvedFrame, body: number): boolean =>
    (frame.type === "derived"
      ? frame.of.some((one) => names(one, body)) || frame.bodies.includes(body)
      : frame.body === body);
  return Array.from(relations).flatMap((relation) => {
    const [a, b] = staging.statements[relation]!.frames;
    const [givesB, givesA]: readonly boolean[] = [b!, a!].map((frame) =>
      here.some(
        ({ body, relations }) => relations.includes(relation) && names(frame, body),
      ),
    );
    return givesA || givesB
      ? [{ a: a!, b: b!, lead: givesA && givesB ? 0.5 : givesB ? 1 : 0 }]
      : [];
  });
}
