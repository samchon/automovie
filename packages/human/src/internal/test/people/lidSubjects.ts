import type { IAutoMovieHumanParameters } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import type { IHumanCaptureSkinHost } from "../../../executable/capture/IHumanCaptureSkinHost";
import { createHumanCommissionedSubject } from "../../../executable/createHumanCommissionedSubject";
import * as shapeSubjectsModule from "../../../executable/shapeSubjects";

/** Compare the adult survey heads and their blinks at the limit of a vanishing crease. */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  return subjects.onPage();
}

export namespace subjects {
  /** Bind the blink archive to the page hosting this inspection. */
  export function onPage(host?: IHumanCaptureSkinHost): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
    const offered: Record<string, IAutoMovieRenderDrawSubject> = {};
    for (const sex of ["f", "m"]) {
      const source = HUMAN_CAPTURE_PEOPLE[`${sex}-average`]!.parameters;
      for (const [fold, creaseDepth] of [["none", 0], ["faint", 1e-6], ["full", 1.5]] as const) {
        const name = `${sex}-crease-${fold}`;
        const eye = {
          palpebralFissureLength: 30, palpebralFissureHeight: 11,
          canthalTilt: 0, creaseHeight: 11, creaseDepth,
        };
        const parameters: IAutoMovieHumanParameters = {
          ...source,
          head: {
            ...source.head,
            face: { ...source.head.face, eyePair: { left: eye, right: eye } },
          },
        };
        offered[`${name}.shape.head`] = { create: () => shapeSubjectsModule.subjects(parameters)["shape.head"]!.create() };
        // The revision seeds the lashes. The measurements distinguish the archives.
        offered[`${name}@lash-matrix`] = createHumanCommissionedSubject(
          name, "lash-matrix", { shape: `${sex}-average`, parameters }, undefined, undefined, host,
        );
      }
    }
    return offered;
  }
}
