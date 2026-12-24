import type { IAutoMovieCompilerLocation, IAutoMovieHumanInput } from "@automovie/interface";

import { HumanPopulationBuild } from "../population/HumanPopulationBuild";
import { HumanPopulationEnds } from "../population/HumanPopulationEnds";
import type { IMotionFeatureCase } from "./feature/IMotionFeatureCase";

/** Keep each actor's original registration paired with its own measurements. */
export function captureBody(
  body: IMotionFeatureCase.IPerformer["body"],
  location: IAutoMovieCompilerLocation | undefined,
): IAutoMovieHumanInput {
  if (typeof body !== "string") return body;
  const end = HumanPopulationEnds.ENDS.find((person) => person.name === body);
  if (end === undefined) throw new Error(`Unknown population body ${body}`);
  const { parameters, massKg } = HumanPopulationBuild.subject(end);
  return { type: "human", id: body, location, parameters, massKg };
}
