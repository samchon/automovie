import {
  AutoMovieHumanBodyAnatomy,
  AutoMovieHumanCanonicalBody,
} from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { AutoMovieMotionHumanBody } from "@automovie/motions";

import { PLAYGROUND_BODIES } from "../data/PLAYGROUND_BODIES";

/**
 * The prepared bodies of the playground: each person of `PLAYGROUND_BODIES` as
 * the canonical body `@automovie/human` builds and the body
 * `@automovie/motions` performs with, made as a production makes it: from the
 * canonical body's rig, profile and anthropometry and the person's sex, which
 * the laws measured by sex read.
 *
 * Preparing a body takes about two seconds, so each is prepared once, when a
 * composition first names it, and kept for the life of the page.
 */
export namespace PlaygroundBodies {
  /** Declare a gallery subject without predicting missing landmarks or age. */
  export function source(body: string, id: string): IAutoMovieHumanInput {
    if (!has(body)) throw new Error(`Unknown gallery body ${body}.`);
    const entry = PLAYGROUND_BODIES[body]!;
    const { pose: _pose, ...parameters } = entry.parameters;
    return {
      type: "human", id, parameters, massKg: entry.mass,
      location: { file: "gallery/src/playground/data/PLAYGROUND_BODIES.ts", line: 1, column: 1 },
    };
  }

  /** One prepared body. */
  export interface IPrepared {
    /** The canonical body, which the polygon man is drawn from. */
    canonical: IAutoMovieHumanCanonicalBody.IBody;

    /** The body a performance is planned on. */
    body: IAutoMovieMotionHumanBody;

    /** Borrow the body's pose reader with a separate bind skeleton for each figure. */
    display(): IAutoMovieHumanCanonicalBody.IDisplay;
  }

  const prepared: Map<string, IPrepared> = new Map();

  /** Whether the installed playground declares this body. */
  export function has(id: string): boolean {
    return Object.hasOwn(PLAYGROUND_BODIES, id);
  }

  /**
   * The prepared body of an id.
   *
   * @param id A key of `PLAYGROUND_BODIES`.
   * @returns The body.
   * @throws {Error} When no body has that id, naming the ones that exist.
   */
  export function get(id: string): IPrepared {
    const known: IPrepared | undefined = prepared.get(id);
    if (known !== undefined) return known;

    if (!has(id))
      throw new Error(
        `No body is named ${id}; the playground has ${Object.keys(PLAYGROUND_BODIES).join(", ")}`,
      );
    const entry: PLAYGROUND_BODIES.IEntry = PLAYGROUND_BODIES[id]!;

    const canonical: IAutoMovieHumanCanonicalBody.IBody =
      AutoMovieHumanCanonicalBody.prepare(entry.parameters, {
        mass: entry.mass,
        id,
      });
    let display: IAutoMovieHumanCanonicalBody.IDisplay | undefined;
    const made: IPrepared = {
      canonical,
      display() {
        // Only a drawable take needs the carrier offsets. Posed placements are fresh per read.
        display ??= AutoMovieHumanCanonicalBody.prepareDisplay(canonical);
        return { bones: structuredClone(display.bones), posed: display.posed };
      },
      body: AutoMovieMotionHumanBody.create(
        canonical.skeleton,
        canonical.profile,
        canonical.anthropometry,
        AutoMovieHumanBodyAnatomy.sexOf(entry.parameters),
      ),
    };
    prepared.set(id, made);
    return made;
  }
}
