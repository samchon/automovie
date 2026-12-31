import type { IAutoMovieHumanParameters } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_CAPTURE_ADULT_AGE } from "../../../executable/capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAPTURE_STANCES } from "../../../executable/capture/HUMAN_CAPTURE_STANCES";
import type { IHumanCapturePerson } from "../../../executable/capture/IHumanCapturePerson";
import type { IHumanCaptureSkinHost } from "../../../executable/capture/IHumanCaptureSkinHost";
import type { IHumanCaptureSurveyRequest } from "../../../executable/capture/IHumanCaptureSurveyRequest";
import type { IHumanCaptureSurveyScene } from "../../../executable/capture/IHumanCaptureSurveyScene";
import { bareHumanParameters } from "../../../executable/capture/bareHumanParameters";
import { inspectHumanShapeEdges } from "../../../executable/capture/inspectHumanShapeEdges";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { prepareHumanAbdominalTrace } from "../../../executable/capture/prepareHumanAbdominalTrace";
import { tellHumanSkinStage } from "../../../executable/capture/tellHumanSkinStage";
import { createHumanCommissionedSubject } from "../../../executable/createHumanCommissionedSubject";
import * as shapeSubjectsModule from "../../../executable/shapeSubjects";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";

/**
 * Compare an adult's stored skin through the poses of the capture survey.
 * The optional layer pairs are controlled inputs in millimetres. They change
 * neither the waist tapes nor the identity used as the revision of the person.
 * Compare the same slot of two surveys by its height and the outer skin there.
 * Vertex and face numbers are local to one preparation, even at the same waist.
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  return subjects.onPage();
}

export namespace subjects {
  /** Bind archive requests to the page that owns this set of subjects. */
  export function onPage(
    host?: IHumanCaptureSkinHost,
  ): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
    const offered: Record<string, IAutoMovieRenderDrawSubject> = {};
    const offer = (name: string, source: IAutoMovieHumanParameters): void => {
      const parameters = bareHumanParameters(source);
      const person = { shape: name, parameters };
      offered[`${name}.edges@pose-matrix`] = inspectHumanShapeEdges(name, (inspect) =>
        createHumanCommissionedSubject(name, "pose-matrix", person, undefined, inspect, host));
      function traceSubject(
        id: string,
        wearer: IHumanCapturePerson,
        survey?: readonly IHumanCaptureSurveyRequest[],
      ): IAutoMovieRenderDrawSubject {
        const create = async (): Promise<IHumanCaptureSurveyScene> => {
          const report = (line: string): void => tellHumanSkinStage(id, line, undefined, host);
          let trace: ReturnType<typeof prepareHumanAbdominalTrace>;
          const matrix = await createHumanCommissionedSubject(id, survey ? "survey" : "pose-matrix", wearer, survey, (prepared) => {
            trace = prepareHumanAbdominalTrace(prepared, humanBodyAnatomyResolve(wearer.parameters), report);
          }, host).create() as IHumanCaptureSurveyScene;
          const seen = new Set<IHumanCaptureSurveyScene["frames"][number]["action"]>();
          return {
            ...matrix,
            seek: async (seconds: number): Promise<void> => {
              await matrix.seek(seconds);
              const { action } = matrix.shown();
              if (seen.has(action)) return;
              report(action.name);
              trace(action.pose);
              seen.add(action);
            },
          };
        };
        return { create };
      }
      const bends = subjects.bends();
      offered[`${name}.abdomen@pose-matrix`] = traceSubject(name, person);
      offered[`${name}.abdomen@survey`] = traceSubject(name, person, bends);
      for (const rectusAbdominisThickness of [8, 14])
        for (const abdominalSubcutaneousFatThickness of [6, 28]) {
          const { body } = parameters;
          const variant = {
            ...parameters,
            body: { ...body, anatomy: { ...body.anatomy, rectusAbdominisThickness, abdominalSubcutaneousFatThickness } },
          };
          const id = `${name}.layers-${rectusAbdominisThickness}-${abdominalSubcutaneousFatThickness}`;
          const selected = { shape: name, parameters: variant };
          offered[`${id}.trunk`] = shapeSubjectsModule.subjects(variant)["shape.trunk"]!;
          offered[`${id}@mannequin`] = createHumanCommissionedSubject(id, "mannequin", selected, undefined, undefined, host);
          offered[`${id}@survey`] = traceSubject(id, selected, bends);
        }
    };
    for (const [name, person] of Object.entries(HUMAN_CAPTURE_PEOPLE))
      if (name === person.shape) offer(name, person.parameters);
    for (const [name, { parameters }] of Object.entries(HUMAN_CAST))
      if ((parameters.body.ageYears ?? 0) >= HUMAN_CAPTURE_ADULT_AGE) offer(name, parameters);
    return offered;
  }

  /**
   * Keep the original numbered matrix intact. The second survey changes
   * thigh angles before bringing the arms forward. The last pose solves
   * contact between the two inner thighs in the person's own rig.
   */
  export function bends(): readonly IHumanCaptureSurveyRequest[] {
    const { UpperLeg, LowerLeg } = HUMAN_CAPTURE_STANCES.seated;
    return [{
      poses: [
        "neutral", "hips-bent-square", { name: "seated-legs", stance: { UpperLeg, LowerLeg } },
        "seated", "seated-thighs-together",
      ],
      of: ["body"],
      from: ["front-left"],
    }];
  }
}
