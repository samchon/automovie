import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IMovementSource } from "./IMovementSource";

/** List the relations of a phase that carry a body, each with the side that gives the place. */
export function listCarriers(
  { staging, schedule, phase }: Pick<IMovementSource, "staging" | "schedule" | "phase">,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  if (!held.success) return [];
  const here: readonly AutoMovieKinematicsHolderReading.IHeld[] = held.value.filter(
    (one) => one.phase === phase,
  );
  const names = (frame: IAutoMovieResolvedFrame, body: number): boolean =>
    (frame.type === "derived"
      ? frame.of.some((one) => names(one, body)) || frame.bodies.includes(body)
      : frame.body === body);
  return Array.from(schedule.phases[phase]!.relations).flatMap((relation) => {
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
