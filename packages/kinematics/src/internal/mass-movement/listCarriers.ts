import type { IAutoMovieResolvedFrame } from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IMovementSource } from "./IMovementSource";
import { heldByPhaseOf } from "./heldByPhaseOf";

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
