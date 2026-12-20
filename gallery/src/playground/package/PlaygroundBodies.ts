import type { IAutoMovieHumanInput } from "@automovie/interface";

import { PLAYGROUND_BODIES } from "../data/PLAYGROUND_BODIES";

/**
 * The declared bodies of the playground: each person of `PLAYGROUND_BODIES`
 * submitted through the compiler SDK with its public Human parameters and
 * authored mass, with no page-side body cache.
 */
export namespace PlaygroundBodies {
  /** Declare a gallery subject without predicting missing landmarks or age. */
  export function source(body: string, id: string): IAutoMovieHumanInput {
    if (!has(body))
      throw new Error(
        `No body is named ${body}; the playground has ${Object.keys(PLAYGROUND_BODIES).join(", ")}`,
      );
    const entry: PLAYGROUND_BODIES.IEntry = PLAYGROUND_BODIES[body]!;
    const { pose: _pose, ...parameters } = entry.parameters;
    return {
      type: "human",
      id,
      parameters,
      massKg: entry.mass,
      location: { file: "gallery/src/playground/data/PLAYGROUND_BODIES.ts", line: 1, column: 1 },
    };
  }

  /** Whether the installed playground declares this body. */
  export function has(id: string): boolean {
    return Object.hasOwn(PLAYGROUND_BODIES, id);
  }
}
