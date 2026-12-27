import type {
  AutoMovieBodySide,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { IHumanBodySources } from "../body-anatomy/IHumanBodySources";
import type { IHumanBodyDefinition } from "../body-anatomy/body-anatomy/IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../body-anatomy/body-sources/humanBodySourcesCreate";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../head/head-landmarks/humanHeadLandmarksOf";
import { humanHeadParameterConstraints } from "../parameter-resolution/humanHeadParameterConstraints";
import { HUMAN_TAPE_LAW } from "./HUMAN_TAPE_LAW";
import type { IHumanMeasureLaw } from "./IHumanMeasureLaw";

/**
 * The relations among a person's measures that the figure and the skin are built
 * on, each judged by the law that builds the part.
 *
 * The head's joints read the eye globes, and the limbs hang from the shoulders
 * and from the head's joints, so the eye globes are judged before the head, the
 * head before the shoulders and the shoulders before the limbs.
 *
 * Laws that judge the same person one after the other share its anatomy and its
 * placements. Ask for new laws for each settlement, and change no person in between.
 */
export function humanMeasureLaws(): readonly IHumanMeasureLaw<IParameters>[] {
  const anatomy: (person: IParameters) => IHumanBodyDefinition =
    keepLast((person: IParameters) => humanBodyAnatomyPrepare(person));
  /** The placements that the limbs share. */
  const sources: (person: IParameters) => IHumanBodySources.IOriginal =
    keepLast((person: IParameters) => humanBodySourcesCreate(anatomy(person)));
  return [
    HUMAN_TAPE_LAW,
    ...(["left", "right"] as const).map((
      side: AutoMovieBodySide,
    ): IHumanMeasureLaw<IParameters> => ({
      fields: [["head", "face", "eyeGlobe", side]],
      judge: (person: IParameters): string | null =>
        refusal((): void => void resolveHumanEyeGlobe(person.head.face.eyeGlobe?.[side])),
    })),
    {
      fields: [
        ...[
          "length", "cephalicIndex", "height", "faceHeight",
          "subnasaleAheadOfGlabella", "glabellaAheadOfNasion", "glabellaAboveNasion",
          "pogonionAheadOfGlabella", "pogonionAboveMenton",
          "tragionNasionDepth", "tragionSubnasaleDepth", "tragionGnathionDepth",
          "upperLipProtrusion", "lowerLipProtrusion", "bitragionBreadth", "nasalBridgeLength",
          "tragionTopOfHead", "upperFacialHeight", "upperLipHeight", "bitragionCoronalArc",
        ].map((key: string): string[] => ["head", key]),
        ["head", "face", "nose", "height"],
        ["head", "face", "nose", "protrusion"],
        ["head", "face", "mouth", "upperVermilionHeight"],
        ["head", "face", "mouth", "lowerVermilionHeight"],
      ],
      judge: (person: IParameters): string | null => {
        const errors: IAutoMovieHumanError[] = [];
        humanHeadParameterConstraints(person.head, "", errors);
        return errors[0]?.reason ?? refusal((): void => {
          const { measures }: IHumanBodyDefinition = anatomy(person);
          const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(person, measures);
          humanHeadLandmarksOf(measures, head, humanHeadJointsOf(measures, head));
        });
      },
    },
    {
      fields: [
        "biacromialBreadth", "acromialHeight", "cervicaleHeight", "suprasternaleHeight",
        "neckBaseCircumference", "neckCircumference", "inseam",
      ].map((key: string): string[] => ["body", "anatomy", key]),
      judge: (person: IParameters): string | null => refusal((): void => void sources(person)),
    },
    ...(["left", "right"] as const).flatMap((
      side: AutoMovieBodySide,
    ): IHumanMeasureLaw<IParameters>[] => [
      {
        fields: [
          ["extremities", "hands", side],
          ["extremities", "arms", side],
          ["body", "anatomy", "upperArmLength"],
          ["body", "anatomy", "forearmLength"],
        ],
        judge: (person: IParameters): string | null =>
          refusal((): void => void sources(person).limbRest().arm(side)),
      },
      {
        fields: [
          ["extremities", "feet", side],
          ["extremities", "legs", side],
          ["body", "anatomy", "midpatellaHeight"],
          ["body", "anatomy", "inseam"],
        ],
        judge: (person: IParameters): string | null =>
          refusal((): void => void sources(person).limbRest().leg(side)),
      },
    ]),
  ];
}

type IParameters = IAutoMovieHumanParameters;

/** Keep what was prepared for the person asked last. A person who cannot be prepared is asked again. */
function keepLast<Part>(
  prepare: (person: IParameters) => Part,
): (
  person: IParameters,
) => Part {
  let last: { readonly person: IParameters; readonly part: Part } | undefined;
  return (person: IParameters): Part => {
    if (last?.person !== person) last = { person, part: prepare(person) };
    return last.part;
  };
}

/** What a law says when it cannot build its part. */
function refusal(build: () => void): string | null {
  try {
    build();
    return null;
  } catch (error) {
    if (error instanceof TypeError || !(error instanceof Error)) throw error;
    return error.message;
  }
}
