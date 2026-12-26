import type { IAutoMovieModel } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import { buildExplicitModelScene } from "./buildExplicitModelScene";
import { HUMAN_CAPTURE_PEOPLE } from "./capture/HUMAN_CAPTURE_PEOPLE";
import { type HumanCaptureMatrixName, HUMAN_CAPTURE_POSES } from "./capture/HUMAN_CAPTURE_POSES";
import type { IHumanCapturePerson } from "./capture/IHumanCapturePerson";
import type { IHumanCaptureSurveyRequest } from "./capture/IHumanCaptureSurveyRequest";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { createHumanCommissionedSubject } from "./createHumanCommissionedSubject";

/*
 * The Human figure as the subjects a draw-only page offers: every person the
 * package defines, by name, in each pose it is drawn in, for
 * `automovie capture --module src/executable/subjects.ts` and the inspector.
 *
 * `f1` is the woman whose measures the forms were fitted on, and `f1-finished`
 * is the same woman finished. `f-average` and `m-average` are the averages of a
 * survey. `human` in
 * the props draws an explicit person under its own namespace instead, who must state
 * an age of at least `HUMAN_CAPTURE_ADULT_AGE`. Each is
 * named `<person>@<pose>`, and each posed subject binds its skin once.
 *
 * The person switches skin, hair, brows and lashes. Judge the shape on
 * `f-average` and the appearance on `f-finished`, the same woman finished. An
 * explicit person is `human` as authored and `human.shape` without them. Both
 * sides share the prepared skin, the poses and the cameras.
 *
 * `survey` in the props adds the subject `<person>@survey`, which draws any pose of any person from any view:
 * `{"survey":[{"poses":["seated",{"name":"bow","stance":{"spine":[0.8]}}],"of":["body","knee"],"from":["front","right"]}]}`.
 * A stance gives each joint as shares of the person's own range, and
 * `HUMAN_CAPTURE_STANCES`, `HUMAN_CAPTURE_TOUCHES` and `HUMAN_CAPTURE_REGIONS` have the names.
 * The other subjects are such lists too, in `HUMAN_CAPTURE_SURVEYS`. The caption of every
 * picture names its pose, its region and its view, and each picture is as large as the part is on that person.
 *
 * `style-outfit` requires an opaque, covered sports set on every pose. The
 * unqualified name chooses the finished adult survey figure. Use
 * `human@style-outfit` for a commissioned person.
 * `report` presents body poses, hand details and facial expressions.
 * `report-dressed` and `underwear` draw a matte figure in the author's underwear or a sports set, and
 * `dressed` the finished person in it.
 * `outfit` draws a shirt, `outfit-coat` a coat over it and `outfit-hoodie` a hoodie,
 * each with trousers and cut to the neutral skin's own measures. A subject drapes
 * only the clothes that it shows. Use the beauty pass for garment colour.
 * `body-matrix` shows every named pose and each joint at its limits and halfway from around (#5118), and
 * `body-closeups` the regions that each of them moves.
 * `expression-matrix` draws each facial channel and preset, partial strengths
 * and combinations of emotion, blink and gaze, and `blink-matrix` each quarter of a blink.
 * `mouth-matrix` covers the jaw and tongue ranges. `combined-matrix` combines
 * body poses, facial actions and dialogue. `tongue-matrix` shows the tongue at
 * rest and each field at its extremes with `jawOpen` at 0.8 (#5090). Press has
 * only a positive extreme. `contact-matrix` seeks across the poses of the skin's self-contact
 * (#5093) that `listHumanCaptureContactPoses` lists, marking each pose's
 * crossing triangles and reporting its region pairs. `contact-matrix-before`
 * draws the same poses without skin contact. `viseme-matrix` draws each viseme
 * and a spoken phrase (#5092). `hair-matrix` compares scalp coverage, tints
 * and brows on the same head. `lash-matrix` measures each drawn lash on the
 * posed lids through blinking, gaze and a turned head.
 *
 * `model` adds a `model` subject that draws an explicit mesh in the figure
 * frame on the same stage, for a comparison under one fixed view.
 */
export function subjects(props?: unknown): Readonly<
  Record<string, IAutoMovieRenderDrawSubject>
> {
  const { survey }: { survey?: readonly IHumanCaptureSurveyRequest[] } = props ?? {};
  // A commissioned subject has its own namespace. It must never resolve a
  // reference person, even when admission or construction fails.
  if (
    typeof props === "object" &&
    props !== null &&
    Object.hasOwn(props, "human")
  ) {
    const { human } = props as { human: unknown };
    const admission = AutoMovieHumanParameters.decode(
      JSON.stringify(human),
      "auto",
    );
    if (!admission.success)
      throw new Error("Invalid capture parameters.", { cause: admission.errors });
    const { parameters } = admission.value;
    return commission({
      human: { shape: "human.shape", parameters },
      "human.shape": { shape: "human.shape", parameters: bareHumanParameters(parameters) },
    }, survey);
  }
  const { model } = (props ?? {}) as { model?: IAutoMovieModel };
  const people: Record<string, IAutoMovieRenderDrawSubject> =
    commission(HUMAN_CAPTURE_PEOPLE, survey);
  return {
    ...people,
    "style-outfit": people["f-finished@style-outfit"]!,
    ...(model === undefined
      ? {}
      : { model: { create: async () => buildExplicitModelScene(model) } }),
  };
}

/** Every matrix each person's skin can be drawn in. */
function commission(
  people: Readonly<Record<string, IHumanCapturePerson>>,
  survey?: readonly IHumanCaptureSurveyRequest[],
): Record<string, IAutoMovieRenderDrawSubject> {
  const matrices: readonly HumanCaptureMatrixName[] = [...HUMAN_CAPTURE_POSES, ...(survey ? ["survey" as const] : [])];
  return Object.fromEntries(
    Object.entries(people).flatMap(([name, person]) =>
      matrices.map((pose): [string, IAutoMovieRenderDrawSubject] => [
        `${name}@${pose}`,
        createHumanCommissionedSubject(name, pose, person, survey),
      ]),
    ),
  );
}
