import type { IAutoMovieCompilerLocation, IAutoMovieHumanInput } from "@automovie/interface";

import { HumanPopulation } from "../population/HumanPopulation";
import { HumanPopulationAnchors } from "../population/HumanPopulationAnchors";
import type { IMotionFeatureCase } from "./feature/IMotionFeatureCase";

/** Keep each actor's original registration paired with its own measurements. */
export function captureBody(
  body: IMotionFeatureCase.IPerformer["body"],
  location: IAutoMovieCompilerLocation,
): IAutoMovieHumanInput {
  if (typeof body !== "string") return body;
  const end = HumanPopulation.ENDS.find((person) => person.name === body);
  if (end === undefined) throw new Error(`Unknown population body ${body}`);
  // The boundary generator estimates these tapes from other measures. In
  // particular, flexed forearm girth cannot supply a relaxed circumference.
  const { parameters, massKg } = HumanPopulation.subject(end);
  for (const field of HumanPopulationAnchors.ANCHORED)
    delete parameters.body.anatomy[field];
  return { type: "human", id: body, location, parameters, massKg };
}
