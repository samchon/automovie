import type { IAutoMovieCompilerLocation, IAutoMovieHumanInput } from "@automovie/interface";
import { captureBody } from "@automovie/motions/src/executable/cases/captureBody";
import { HumanPopulationEnds } from "@automovie/motions/src/executable/population/HumanPopulationEnds";

import { PLAYGROUND_BODIES } from "../../scenes/data/PLAYGROUND_BODIES";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/**
 * The model a performer has: the one its composition declares, or the person that it names in the
 * stock or else in the measured population, whose names the staged cases use too.
 *
 * @param id The performer's subject id, which the model takes, so two performers may share
 *   one declaration.
 * @returns The model, or null when neither has anybody of that name.
 */
export function performerModel(
  body: IPlaygroundComposition.Body,
  id: string,
): Exclude<IPlaygroundComposition.Body, string> | null {
  if (typeof body !== "string") return { ...body, id };
  if (!Object.hasOwn(PLAYGROUND_BODIES, body)) {
    const measured = HumanPopulationEnds.ENDS.find(({ name }) => name === body);
    return measured === undefined ? null : { ...captureBody(measured.name, LOCATION), id };
  }
  const { parameters: { pose: _pose, ...parameters }, mass }: PLAYGROUND_BODIES.IEntry = PLAYGROUND_BODIES[body]!;
  return {
    type: "human",
    id,
    parameters,
    massKg: mass,
    location: LOCATION,
  };
}

/** Where the stock of people is stated. */
const LOCATION: IAutoMovieCompilerLocation = { file: "gallery/src/scenes/data/PLAYGROUND_BODIES.ts", line: 1, column: 1 };

export namespace performerModel {
  /** The model of a performer who is a person, or null for any other. */
  export function human(body: IPlaygroundComposition.Body, id: string): IAutoMovieHumanInput | null {
    const model = performerModel(body, id);
    return model?.type === "human" ? model : null;
  }

  /** The model of a performer whom a scene or a check knows to be a person. */
  export function person(body: IPlaygroundComposition.Body, id: string): IAutoMovieHumanInput {
    const model: IAutoMovieHumanInput | null = human(body, id);
    if (model === null)
      throw new Error(`${bodyName(body)} is no person; the stock has ${Object.keys(PLAYGROUND_BODIES).join(", ")}`);
    return model;
  }

  /** What a text calls a body: its name in the stock, or the id it is declared with. */
  export function bodyName(body: IPlaygroundComposition.Body): string {
    return typeof body === "string" ? body : body.id;
  }
}
