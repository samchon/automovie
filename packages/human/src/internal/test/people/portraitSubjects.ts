import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieRenderCaptureRecord, type IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import type { IHumanCapturePerson } from "../../../executable/capture/IHumanCapturePerson";
import { bareHumanParameters } from "../../../executable/capture/bareHumanParameters";
import { inspectHumanShapeEdges } from "../../../executable/capture/inspectHumanShapeEdges";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { M_FINISHED_PARAMETERS } from "../../../executable/capture/people/M_FINISHED_PARAMETERS";
import { F_FINISHED_PARAMETERS } from "../../../executable/capture/skin-appearance/F_FINISHED_PARAMETERS";
import { createHumanCommissionedSubject } from "../../../executable/createHumanCommissionedSubject";
import * as shapeSubjectsModule from "../../../executable/shapeSubjects";
import { HUMAN_TEST_PEOPLE } from "./HUMAN_TEST_PEOPLE";
import { repeatHumanHeadViews } from "./repeatHumanHeadViews";

/**
 * Offer a studio portrait only when the person has an authored finish.
 *
 * Each cast member keeps the head and mannequin comparisons. The prepared
 * poses require sportswear for minors even on a head camera. Add `.edges`
 * after `.shape` to trace the restored and posed meshes. `f1` is here by
 * her head alone.
 *
 * The original adults keep their own measurements. Their survey records
 * state no ages, so the list below states that they are adults. The child belongs
 * to the numerical checks alone.
 *
 * @param record Optional earlier head record.json passed through capture --props.
 * @internal
 */
export function subjects(record?: unknown): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const offered: Record<string, IAutoMovieRenderDrawSubject> = {};
  function clay(name: string, pose: "head" | "mannequin", person: IHumanCapturePerson): void {
    const bare = { ...person, parameters: bareHumanParameters(person.parameters) };
    const id: string = `${name}.shape`;
    offered[`${id}@${pose}`] = createHumanCommissionedSubject(id, pose, bare);
    offered[`${id}.edges@${pose}`] = inspectHumanShapeEdges(id, (inspect) =>
      createHumanCommissionedSubject(id, pose, bare, undefined, inspect));
  }
  function offer(name: string, person: Omit<IHumanCapturePerson, "shape">): void {
    if (Object.hasOwn(offered, name) || Object.hasOwn(offered, `${name}@head`))
      throw new Error(`Duplicate portrait name ${name}.`);
    if (person.parameters.appearance !== undefined)
      offered[name] = createHumanCommissionedSubject(name, "portrait", { ...person, shape: name });
    offered[`${name}@head`] = createHumanCommissionedSubject(name, "head", { ...person, shape: name });
    for (const pose of ["head", "mannequin"] as const) clay(name, pose, { ...person, shape: name });
  }
  const f1: IHumanCapturePerson = HUMAN_CAPTURE_PEOPLE["f1-finished"]!;
  offered["f1@head"] = createHumanCommissionedSubject("f1", "head", f1);
  offered["f1.shape@head"] = createHumanCommissionedSubject(
    "f1.shape", "head", { ...f1, parameters: bareHumanParameters(f1.parameters) },
  );
  const adults: readonly (keyof typeof HUMAN_TEST_PEOPLE)[] = [
    "averageWoman", "averageMan", "smallWoman", "largeWoman", "smallMan", "largeMan", "heavyMan", "unequalWoman",
  ];
  for (const name of adults) {
    const parameters: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE[name].params;
    for (const [region, subject] of Object.entries(shapeSubjectsModule.subjects(parameters))) {
      const id: string = `${name}.${region}`;
      if (Object.hasOwn(offered, id)) throw new Error(`Duplicate portrait name ${id}.`);
      offered[id] = subject;
    }
    const finish: IAutoMovieHumanParameters = parameters.body.anatomy.sex === "female"
      ? F_FINISHED_PARAMETERS : M_FINISHED_PARAMETERS;
    offer(name, {
      parameters: { ...parameters, appearance: finish.appearance!, pigmentation: finish.pigmentation! },
    });
  }
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST)) {
    offer(name, { parameters });
  }
  if (record === undefined || record === null) return offered;
  const earlier = AutoMovieRenderCaptureRecord.comparison(record);
  const subject = typeof record === "object" && "subject" in record ? record.subject : undefined;
  const name = subject && typeof subject === "object" && "name" in subject ? subject.name : undefined;
  if (!earlier || typeof name !== "string" || !name.endsWith("@head") || !Object.hasOwn(offered, name))
    throw new Error("Expected an earlier record of a head in this survey.");
  return { [name]: repeatHumanHeadViews(offered[name]!, earlier.rows) };
}
