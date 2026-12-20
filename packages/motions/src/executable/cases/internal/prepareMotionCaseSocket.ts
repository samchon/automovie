import type {
  AutoMovieHumanoidSocket,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireValue } from "../requireValue";

/**
 * Read a body socket's displayed world point from a retained performance reader.
 * The caller must request `{ type: "site", performer: subject, path: [name] }`.
 */
export function prepareMotionCaseSocket(
  reader: IAutoMoviePerformanceReader,
  subject: string,
  name: AutoMovieHumanoidSocket,
): (t: number) => IAutoMovieVector3 {
  return (t: number): IAutoMovieVector3 => {
    const sample = requireValue(reader.read({ filmSecond: t }));
    const actor = sample.performers.find((row) => row.id === subject);
    const frame = actor?.frames.find(
      (row) => row.type === "site" && row.path.length === 1 && row.path[0] === name,
    );
    if (frame === undefined)
      throw new Error(`Missing retained site ${name} for ${subject} at ${t} s.`);
    return frame.world.translation;
  };
}
