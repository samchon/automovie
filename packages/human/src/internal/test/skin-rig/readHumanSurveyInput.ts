import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { createHumanPerson } from "../../measure-estimate/createHumanPerson";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { PEOPLE } from "../people/PEOPLE";
import { createHumanParameterExample } from "../people/createHumanParameterExample";
import { perturbHumanSurvey } from "../people/perturbHumanSurvey";

type Survey = Parameters<typeof createHumanPerson>[0];

interface IInput {
  readonly params: IAutoMovieHumanParameters;
  readonly record?: Survey;
  readonly source: "parameters" | "record" | "override" | "perturbation";
}

type Source =
  | { readonly human: IAutoMovieHumanParameters }
  | ({ readonly record: Survey } | { readonly capture: string }) & {
    readonly override?: Partial<Omit<IAutoMovieHumanParameters, "head">> & {
      readonly head?: Partial<IAutoMovieHumanParameters["head"]>;
    };
  };

/** Read the declaration in its original family. Equal names in different families need not describe the same body. */
export function readHumanSurveyInput(id: string, external: readonly Source[]): IInput {
  const [group, key, extra] = id.split(":");
  if (!key || extra !== undefined) throw new RangeError("Expected family and key.");
  if (group === "test" && Object.hasOwn(HUMAN_TEST_PEOPLE, key)) {
    const name = key as keyof typeof HUMAN_TEST_PEOPLE;
    return { source: "record", params: HUMAN_TEST_PEOPLE[name].params, record: PEOPLE[name] };
  }
  if (group === "motion" && Object.hasOwn(PEOPLE, key)) {
    const record: Survey = PEOPLE[key as keyof typeof PEOPLE];
    return { source: "record", params: createHumanPerson(record).parameters, record };
  }
  if (group === "cast" && Object.hasOwn(HUMAN_CAST, key)) return { source: "parameters", params: HUMAN_CAST[key]!.parameters };
  if (group === "capture" && Object.hasOwn(HUMAN_CAPTURE_PEOPLE, key)) return { source: "parameters", params: HUMAN_CAPTURE_PEOPLE[key]!.parameters };
  if (group === "example" && key === "synthetic") return { source: "parameters", params: createHumanParameterExample() };
  if (group === "perturbed" && Object.hasOwn(HUMAN_TEST_PEOPLE, key)) {
    const { params } = HUMAN_TEST_PEOPLE[key as keyof typeof HUMAN_TEST_PEOPLE];
    return {
      source: "perturbation", params: { ...params, body: { ...params.body, anatomy: perturbHumanSurvey(params) } },
      record: PEOPLE[key as keyof typeof HUMAN_TEST_PEOPLE],
    };
  }
  if (group === "file" && /^[1-9][0-9]*$/u.test(key)) {
    const source: Source | undefined = external[Number(key) - 1];
    if (!source) throw new RangeError("Missing survey.");
    if ("human" in source) return { source: "parameters", params: source.human };
    const record: Survey | undefined = "record" in source ? source.record : undefined;
    const base: IAutoMovieHumanParameters = "record" in source
      ? createHumanPerson(source.record).parameters
      : HUMAN_CAPTURE_PEOPLE[source.capture]!.parameters;
    const { override } = source;
    const origin = record ? "record" : "parameters";
    if (!override) return { source: origin, params: base, record };
    // These declarations replace the face as a whole. Top-level fields stay where they were supplied.
    return { source: override.body ? "override" : origin, record, params: { ...base, ...override, head: { ...base.head, ...override.head } } };
  }
  throw new RangeError("Unknown survey.");
}
