import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
  IAutoMoviePreparationHost,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderStyle,
  type AutoMovieRenderTextureResolver,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";

import { humanBodyAnatomyResolve } from "../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import type { IHumanTexturedSkin } from "../internal/skin-appearance/IHumanTexturedSkin";
import type { IHumanMatrixStage } from "./IHumanMatrixStage";
import { HUMAN_CAPTURE_CARTOON } from "./capture/HUMAN_CAPTURE_CARTOON";
import type { HumanCaptureMatrixName } from "./capture/HUMAN_CAPTURE_POSES";
import { HUMAN_CAPTURE_RASTER } from "./capture/HUMAN_CAPTURE_RASTER";
import { HUMAN_CAPTURE_SURVEYS } from "./capture/HUMAN_CAPTURE_SURVEYS";
import type { IHumanCaptureActionScene } from "./capture/IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "./capture/IHumanCaptureFigure";
import type { IHumanCaptureFinish } from "./capture/IHumanCaptureFinish";
import type { IHumanCaptureGroup } from "./capture/IHumanCaptureGroup";
import type { IHumanCaptureShot } from "./capture/IHumanCaptureShot";
import type { IHumanCaptureSurveyRequest } from "./capture/IHumanCaptureSurveyRequest";
import type { IHumanCaptureSurveyed } from "./capture/IHumanCaptureSurveyed";
import { buildHumanCaptureContactMatrix } from "./capture/buildHumanCaptureContactMatrix";
import { buildHumanCaptureSurvey } from "./capture/buildHumanCaptureSurvey";
import { buildHumanCaptureVisemeMatrix } from "./capture/buildHumanCaptureVisemeMatrix";
import { describeHumanCartoon } from "./capture/describeHumanCartoon";
import { buildHumanCaptureLashMatrix } from "./capture/eyelashes/buildHumanCaptureLashMatrix";
import { prepareHumanLashMount } from "./capture/eyelashes/prepareHumanLashMount";
import { buildHumanCaptureHairMatrix } from "./capture/hair/buildHumanCaptureHairMatrix";
import { prepareHumanAppearanceMount } from "./capture/hair/prepareHumanAppearanceMount";
import { listHumanHeadShots } from "./capture/head/listHumanHeadShots";
import { listHumanCaptureShots } from "./capture/listHumanCaptureShots";
import { mountHumanCaptureFinish } from "./capture/mountHumanCaptureFinish";
import { buildHumanOutfitMatrix } from "./capture/outfit/buildHumanOutfitMatrix";
import type { HumanOutfit } from "./capture/outfit/declareHumanOutfit";
import { paintHumanCaptureClay } from "./capture/paintHumanCaptureClay";
import type { IHumanCaptureStudio } from "./capture/portrait/IHumanCaptureStudio";
import { prepareHumanPortraitStudio } from "./capture/portrait/prepareHumanPortraitStudio";
import { prepareHumanCapturePoses } from "./capture/prepareHumanCapturePoses";
import { prepareHumanCaptureStand } from "./capture/prepareHumanCaptureStand";
import { prepareHumanCaptureTouch } from "./capture/prepareHumanCaptureTouch";
import { prepareHumanDrawSource } from "./capture/prepareHumanDrawSource";
import { prepareHumanSkinPaint } from "./capture/skin-appearance/prepareHumanSkinPaint";
import { buildHumanDressedMatrix } from "./capture/underwear/buildHumanDressedMatrix";
import { buildHumanUnderwearMatrix } from "./capture/underwear/buildHumanUnderwearMatrix";
import { prepareHumanUnderwearMount } from "./capture/underwear/prepareHumanUnderwearMount";
import { createHumanMatrixStage } from "./createHumanMatrixStage";

/**
 * Draw a prepared person in one matrix.
 *
 * Most matrices are lists of poses, regions and views for one builder. The others add a
 * layer or a measurement of their own to it. A person without a finish is clay in every pass.
 *
 * @param survey The pictures of the matrix `survey`.
 */
export function buildPreparedPoseMatrix(
  person: string,
  pose: HumanCaptureMatrixName,
  prepared: IAutoMovieHumanPreparedSkin,
  phase: (name: string, count?: IAutoMoviePreparationHost.IStageCount) => void,
  author: IAutoMovieHumanParameters,
  { survey = [], appearance }: {
    readonly survey?: readonly IHumanCaptureSurveyRequest[];
    readonly appearance?: {
      readonly textured: IHumanTexturedSkin;
      readonly resolve: AutoMovieRenderTextureResolver;
    };
  } = {},
): IAutoMovieRenderDrawScene {
  // The skin carries the construction's provenance, so a cache hit reports
  // the same geometry diagnostics a cold preparation would.
  tellSkinGeometry(prepared, phase);
  phase("render");
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(
      appearance?.textured.model ?? prepared.model,
      appearance?.resolve,
    );
  let instance: IAutoMovieRenderModelInstance;
  try {
    phase("instance");
    instance = template.instantiate();
  } catch (error) {
    template.dispose();
    throw error;
  }
  let finish: IHumanCaptureFinish | undefined;
  function dispose(): void {
    try {
      finish?.dispose();
    } finally {
      try {
        instance.dispose();
      } finally {
        template.dispose();
      }
    }
  }

  try {
    phase("bounds");
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(author);
    const studio: IHumanCaptureStudio | undefined =
      pose === "portrait" ? prepareHumanPortraitStudio(measures.stature) : undefined;
    const form: boolean = author.appearance === undefined && author.pigmentation === undefined;
    if (form) paintHumanCaptureClay(instance.model.object);
    // Measure the bare figure, so a finished person keeps the shape's cameras.
    const { root, scene, camera, centre, size, light, response }: IHumanMatrixStage =
      // Compare the finished sports views under the same single key
      // as the clay survey without replacing the authored materials.
      createHumanMatrixStage(person, instance.model.object, { studio, form: form || pose === "sports" });
    const sports: boolean = author.body.ageYears !== undefined && author.body.ageYears < 18;
    if (sports) root.visible = false;
    const faults: Error[] = [];
    function checkFinish(): void {
      if (!faults.length) return;
      root.visible = false;
      throw new AggregateError(faults, faults.map((fault: Error): string => fault.message).join("; "));
    }
    const figure: IHumanCaptureFigure = {
      person, prepared, instance, root, scene, camera, centre, size, light, dispose, phase,
      raster: HUMAN_CAPTURE_RASTER, touch: prepareHumanCaptureTouch(author),
      relaxed: prepareHumanCaptureStand(measures, prepared.restBones),
      ...(studio && { studio }),
      ...((studio || sports) && {
        follow(): void {
          finish?.update();
          checkFinish();
        },
      }),
    };
    const readSource: ReturnType<typeof prepareHumanDrawSource> = prepareHumanDrawSource(appearance?.textured.sources);
    const shots = (name: keyof typeof HUMAN_CAPTURE_SURVEYS): IHumanCaptureShot[] =>
      listHumanCaptureShots(HUMAN_CAPTURE_SURVEYS[name].list(surveyedOf(figure)));
    const underwear: Readonly<IAutoMovieHumanUnderwear> = author.appearance?.underwear ?? AutoMovieArchetypeUnderwear.SPORTS;
    const mannequin = (name: "underwear" | "report-dressed"): IMatrix => ({
      bare: true,
      build: () => {
        if (!sports)
          return buildHumanUnderwearMatrix(figure, shots(name), prepareHumanUnderwearMount, underwear, { mannequin: true });
        paintHumanCaptureClay(instance.model.object);
        return outfit("hoodie", () => shots(name)).build();
      },
    });
    // The wardrobe follows the person, including the clay comparison. Framing
    // only the face does not establish coverage in the rest of the scene.
    function outfit(
      worn: HumanOutfit,
      pictures: () => readonly IHumanCaptureShot[] = () =>
        studio ? studio.shots(surveyedOf(figure).pose) : shots("outfit"),
      fps?: number,
    ): IMatrix {
      return {
        build: (): IAutoMovieRenderDrawScene => buildHumanOutfitMatrix(
          figure,
          pictures(),
          measures,
          sports ? "hoodie" : worn,
          author.head.circumference,
          readSource,
          fps,
        ),
      };
    }
    const head = (): readonly IHumanCaptureShot[] => listHumanHeadShots(measures, surveyedOf(figure).pose);
    const commissioned = (): IHumanCaptureShot[] => {
      const { pose: poseOf }: IHumanCaptureSurveyed = surveyedOf(figure);
      return listHumanCaptureShots(survey.map(({ poses, of, from }): IHumanCaptureGroup =>
        ({ actions: poses.map(poseOf), of, ...(from && { from }) })));
    };
    function diagnostic(
      mount: (subject: IHumanCaptureFigure) => IHumanCaptureActionScene,
      bare: boolean = false,
    ): IMatrix {
      return {
        bare,
        build: () => sports
          ? buildHumanOutfitMatrix(figure, mount, measures, "hoodie", author.head.circumference, readSource)
          : mount(figure),
      };
    }
    const contact: IMatrix = diagnostic(buildHumanCaptureContactMatrix);
    const dressed = (required: boolean, surveyName: "dressed" | "sports" = "dressed"): IMatrix => ({
      bare: true,
      build: () => buildHumanDressedMatrix(figure, shots(surveyName), {
        ...(appearance === undefined ? {} : { textured: appearance.textured }),
        paint: prepareHumanSkinPaint,
        appearance: prepareHumanAppearanceMount,
        lashes: prepareHumanLashMount,
        garment: prepareHumanUnderwearMount,
      }, surveyName === "sports" && author.appearance !== undefined
        ? { ...author, appearance: { ...author.appearance, underwear: AutoMovieArchetypeUnderwear.SPORTS } }
        : author, required || sports, sports
        ? (subject, views, attachments) => buildHumanOutfitMatrix(
          subject, views, measures, "hoodie", author.head.circumference, readSource, undefined, attachments,
        )
        : undefined),
    });
    const layered: Readonly<Partial<Record<HumanCaptureMatrixName, IMatrix>>> = {
      underwear: mannequin("underwear"),
      "report-dressed": mannequin("report-dressed"),
      dressed: dressed(false),
      sports: dressed(false, "sports"),
      "style-outfit": dressed(true),
      portrait: outfit(sports ? "hoodie" : "shirt"),
      outfit: outfit("shirt"),
      "outfit-coat": outfit("coat"),
      "outfit-hoodie": outfit("hoodie"),
      "outfit-cartoon": {
        build: () => {
          const matrix: IAutoMovieRenderDrawScene = outfit("shirt").build();
          describeHumanCartoon(root);
          AutoMovieRenderStyle.bind(scene, HUMAN_CAPTURE_CARTOON);
          return matrix;
        },
      },
      "hair-matrix": diagnostic((subject) => buildHumanCaptureHairMatrix(subject, readSource), true),
      "lash-matrix": diagnostic((subject) => buildHumanCaptureLashMatrix(subject, readSource), true),
      "viseme-matrix": diagnostic(buildHumanCaptureVisemeMatrix),
      "contact-matrix": contact,
      "contact-matrix-before": contact,
      head: sports ? outfit("hoodie", head) : {
        build: () => buildHumanCaptureSurvey(
          figure,
          head(),
          { onPoseFaults: (found): void => console.error("The head follows an adjusted pose:", found) },
        ),
      },
      survey: sports ? outfit("hoodie", commissioned) : {
        build: () => buildHumanCaptureSurvey(figure, commissioned()),
      },
    };
    const { bare, build }: IMatrix = layered[pose] ?? {
      build: () => {
        const name = pose as keyof typeof HUMAN_CAPTURE_SURVEYS;
        const { fps }: { readonly fps?: number; readonly list: unknown } = HUMAN_CAPTURE_SURVEYS[name];
        if (sports) return outfit("hoodie", () => shots(name), fps).build();
        return buildHumanCaptureSurvey(figure, shots(name), { ...(fps && { fps }) });
      },
    };

    // An authored person wears hair, brows and lashes unless the matrix mounts its own.
    if (studio && !author.appearance)
      throw new Error("A portrait requires the author's finish.");
    if (author.appearance !== undefined && !bare) {
      phase("finish");
      finish = mountHumanCaptureFinish(
        prepared,
        instance,
        author.appearance,
        { appearance: prepareHumanAppearanceMount, lashes: prepareHumanLashMount },
        readSource,
        studio || sports ? (error: Error): void => { faults.push(error); } : undefined,
      );
      checkFinish();
    }
    phase("matrix");
    const matrix: IAutoMovieRenderDrawScene = build();
    return {
      ...matrix,
      ...response,
      seek: async (seconds: number): Promise<void> => {
        await matrix.seek(seconds);
        // The brows and lashes follow each placement.
        if (!studio && !sports) finish?.update();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

/** One matrix, which is built when it is chosen. */
interface IMatrix {
  /** Whether it draws the figure without the author's hair, brows and lashes of the shared finish. */
  readonly bare?: boolean;
  readonly build: () => IAutoMovieRenderDrawScene;
}

function surveyedOf({ prepared, touch, relaxed }: IHumanCaptureFigure): IHumanCaptureSurveyed {
  return { prepared, pose: prepareHumanCapturePoses(prepared, touch, relaxed) };
}

/**
 * Tell the construction the resolved skin came from: every finding of the
 * realization and of a declared piece, and how many pieces have none. A failed
 * source can leave a drawable host without the missing anatomy, and a cache hit
 * must report the same omissions as a cold preparation.
 */
function tellSkinGeometry(
  prepared: IAutoMovieHumanPreparedSkin,
  phase: Parameters<typeof buildPreparedPoseMatrix>[3],
): void {
  for (const { node, contract, detail } of prepared.constructionDiagnostics)
    phase(`geometry ${node} (${contract}): ${detail}`);
  const pieces: readonly string[] = [...prepared.eyeMeshes, ...prepared.mouthMeshes]
    .map(({ name }: { readonly name: string }): string => name);
  let sound: number = 0;
  for (const name of pieces) {
    const findings: readonly string[] = prepared.pieceDiagnostics[name] ?? [];
    if (findings.length === 0) ++sound;
    for (const finding of findings) phase(`geometry ${name}: ${finding}`);
  }
  if (pieces.length !== 0)
    phase("geometry", { done: sound, total: pieces.length });
}
