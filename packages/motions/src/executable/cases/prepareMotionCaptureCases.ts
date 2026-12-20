import { AutoMovieCompiler } from "@automovie/compiler";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { CAPTURE_BODIES } from "../internal/CAPTURE_BODIES";
import { refusedCapture } from "./refusedCapture";
import type { IMotionFeatureFamily } from "./feature/IMotionFeatureFamily";
import { checkMotionFeatureCase } from "./feature/checkMotionFeatureCase";
import { listMotionFeatureFamilies } from "./feature/listMotionFeatureFamilies";

export namespace prepareMotionCaptureCases {
  /** Keep authored capture inputs distinct from similarly named feature cases. */
  export interface IStaging extends listMotionFeatureFamilies.IStaging {
    householdPlacement?: import("./householdPlacementCases").householdPlacementCases.Placements;
    crossing?: Parameters<typeof import("./everydayStepCases").everydayStepCases>[1];
    lookTiming?: Parameters<typeof import("./everydayLookCases").everydayLookCases>[1];
    reactionCapture?: Parameters<typeof import("./reactionCases").reactionCases>[1];
    throwCapture?: Parameters<typeof import("./throwCases").throwCases>[1];
    throwVariation?: Parameters<typeof import("./throwVariationCases").throwVariationCases>[1];
    ballEquipment?: Parameters<typeof import("./ballStrikeCases").ballStrikeCases>[1];
    athletics?: Parameters<typeof import("./athleticsCases").athleticsCases>[1];
    martialArtCapture?: Parameters<typeof import("./martialArtCases").martialArtCases>[1];
    variation?: Parameters<typeof import("./variationCases").variationCases>[1];
  }
}

/*
 * The captures one name stands for, or none for an unknown name: a sweep or a
 * proficiency fan expands into several. It may read the harness's name filter
 * and skip building the cases it rejects; the harness filters again.
 */
export async function prepareMotionCaptureCases(
  name: string,
  only?: (name: string) => boolean,
  stage?: prepareMotionCaptureCases.IStaging,
): Promise<Iterable<IMotionCaptureCase> | undefined> {
  switch (name) {
    case "feature":
      return featureCases(await listMotionFeatureFamilies(stage), only);
    case "gallery":
      return (await import("./galleryCases")).galleryCases().filter(
        (c: IMotionCaptureCase): boolean => c.name === "gallery",
      );
    case "bodies":
      return (await import("./galleryCases")).galleryCases().filter(
        (c: IMotionCaptureCase): boolean => c.name === "bodies",
      );
    case "colliders":
      return (await import("./colliderCases")).colliderCases(CAPTURE_BODIES, only);
    case "stand":
      return (await import("./standCases")).standCases();
    case "stand-sweep":
      return (await import("./standCases")).standCases(CAPTURE_BODIES, "stand-sweep");
    case "everyday-approach":
      return (await import("./everydayCases")).everydayCases("approach");
    case "everyday-look":
      return (await import("./everydayLookCases")).everydayLookCases(undefined, stage?.lookTiming);
    case "everyday-gesture":
      return (await import("./everydayCases")).everydayCases("gesture", undefined, only);
    case "everyday-rest":
      return (await import("./everydayCases")).everydayCases("rest");
    case "everyday-seat":
      return (await import("./everydayCases")).everydayCases("seat");
    case "everyday-bend":
      return (await import("./everydayCases")).everydayCases("bend");
    case "everyday-step":
      return (await import("./everydayStepCases")).everydayStepCases(undefined, stage?.crossing);
    case "everyday-brace":
      return (await import("./everydayCases")).everydayCases("brace");
    case "everyday-type":
      return (await import("./everydayCases")).everydayCases("type");
    case "everyday-approach-sweep":
      return (await import("./everydayCases")).everydayCases("approach", CAPTURE_BODIES);
    case "everyday-look-sweep":
      return (await import("./everydayLookCases")).everydayLookCases(CAPTURE_BODIES, stage?.lookTiming);
    case "everyday-gesture-sweep":
      return (await import("./everydayCases")).everydayCases("gesture", CAPTURE_BODIES, only);
    case "everyday-rest-sweep":
      return (await import("./everydayCases")).everydayCases("rest", CAPTURE_BODIES);
    case "everyday-seat-sweep":
      return (await import("./everydayCases")).everydayCases("seat", CAPTURE_BODIES);
    case "everyday-bend-sweep":
      return (await import("./everydayCases")).everydayCases("bend", CAPTURE_BODIES);
    case "everyday-step-sweep":
      return (await import("./everydayStepCases")).everydayStepCases(CAPTURE_BODIES, stage?.crossing);
    case "everyday-brace-sweep":
      return (await import("./everydayCases")).everydayCases("brace", CAPTURE_BODIES);
    case "everyday-type-sweep":
      return (await import("./everydayCases")).everydayCases("type", CAPTURE_BODIES);
    case "everyday-stance":
      return (await import("./everydayCases")).everydayCases("stance");
    case "everyday-kneel":
      return (await import("./everydayCases")).everydayCases("kneel");
    case "everyday-seated":
      return (await import("./everydayCases")).everydayCases("seated");
    case "everyday-conversation":
      return (await import("./everydayCases")).everydayCases("conversation");
    case "everyday-stance-sweep":
      return (await import("./everydayCases")).everydayCases("stance", CAPTURE_BODIES);
    case "everyday-kneel-sweep":
      return (await import("./everydayCases")).everydayCases("kneel", CAPTURE_BODIES);
    case "everyday-seated-sweep":
      return (await import("./everydayCases")).everydayCases("seated", CAPTURE_BODIES);
    case "everyday-conversation-sweep":
      return (await import("./everydayCases")).everydayCases("conversation", CAPTURE_BODIES);
    case "reaction":
      return (await import("./reactionCases")).reactionCases(undefined, stage?.reactionCapture);
    case "reaction-sweep":
      return (await import("./reactionCases")).reactionCases(CAPTURE_BODIES, stage?.reactionCapture);
    case "handling-grasp":
      return (await import("./handlingCases")).handlingCases("grasp", undefined, only);
    case "handling-grasp-sweep":
      return (await import("./handlingCases")).handlingCases("grasp", CAPTURE_BODIES, only);
    case "striking":
      return (await import("./strikingCases")).strikingCases(undefined, only);
    case "striking-jab-cover":
      return (await import("./strikingCases")).strikingCases("striking-jab-cover", only);
    case "striking-observed-cover":
      return (await import("./strikingCases")).strikingCases("striking-observed-cover", only);
    case "striking-crosses":
      return (await import("./strikingCases")).strikingCases("striking-crosses", only);
    case "striking-kicks":
      return (await import("./strikingCases")).strikingCases("striking-kicks", only);
    case "striking-redirect":
      return (await import("./strikingCases")).strikingCases("striking-redirect", only);
    case "striking-fooled":
      return (await import("./strikingCases")).strikingCases("striking-fooled", only);
    case "striking-check":
      return (await import("./strikingCases")).strikingCases("striking-check", only);
    case "striking-knee":
      return (await import("./strikingCases")).strikingCases("striking-knee", only);
    case "striking-air":
      return (await import("./strikingCases")).strikingCases("striking-air", only);
    case "variation":
      return (await import("./variationCases")).variationCases(only, stage?.variation);
    case "diversity":
      return (await import("./motionDiversityCases")).motionDiversityCases(only);
    case "hand-face":
      return (await import("./handToFaceCases")).handToFaceCases();
    case "hand-face-sweep":
      return (await import("./handToFaceCases")).handToFaceCases(CAPTURE_BODIES);
    case "throw":
      return (await import("./throwCases")).throwCases(undefined, stage?.throwCapture);
    case "throw-sweep":
      return (await import("./throwCases")).throwCases(CAPTURE_BODIES, stage?.throwCapture);
    case "throw-variation":
      return (await import("./throwVariationCases")).throwVariationCases(undefined, stage?.throwVariation);
    case "climb":
      return (await import("./climbCases")).climbCases();
    case "climb-sweep":
      return (await import("./climbCases")).climbCases(CAPTURE_BODIES);
    case "grapple":
      return (await import("./grappleCases")).grappleCases();
    case "grapple-sweep":
      return (await import("./grappleCases")).grappleCases(CAPTURE_BODIES);
    case "stage-fight":
      return (await import("./stageFightCases")).stageFightCases();
    case "stage-fight-sweep":
      return (await import("./stageFightCases")).stageFightCases(CAPTURE_BODIES);
    case "ball":
      return (await import("./ballStrikeCases")).ballStrikeCases(undefined, stage?.ballEquipment);
    case "ball-sweep":
      return (await import("./ballStrikeCases")).ballStrikeCases(CAPTURE_BODIES, stage?.ballEquipment);
    case "tool":
      return (await import("./toolCases")).toolCases(undefined, only);
    case "tool-sweep":
      return (await import("./toolCases")).toolCases(CAPTURE_BODIES, only);
    case "household":
    case "household-sweep": {
      const bodies = name === "household" ? undefined : CAPTURE_BODIES;
      const { householdPlacementCases } = await import("./householdPlacementCases");
      const placements = householdPlacementCases(bodies, only, stage?.householdPlacement);
      const others = await import("./householdCases")
        .then(({ householdOtherCases }) => householdOtherCases(bodies, only))
        .catch((error: unknown) => [refusedCapture(`${name}-work-and-care`, error)]);
      return (function* () {
        yield* placements;
        yield* others;
      })();
    }
    case "push-pull":
      return (await import("./pushPullCases")).pushPullCases(undefined, only);
    case "push-pull-sweep":
      return (await import("./pushPullCases")).pushPullCases(CAPTURE_BODIES, only);
    case "affection":
      return (await import("./affectionCases")).affectionCases();
    case "affection-sweep":
      return (await import("./affectionCases")).affectionCases(CAPTURE_BODIES);
    case "self":
      return (await import("./selfCases")).selfCases();
    case "self-sweep":
      return (await import("./selfCases")).selfCases(CAPTURE_BODIES);
    case "dance":
      return (await import("./danceCases")).danceCases();
    case "dance-sweep":
      return (await import("./danceCases")).danceCases(CAPTURE_BODIES);
    case "athletics":
      return (await import("./athleticsCases")).athleticsCases(undefined, stage?.athletics);
    case "athletics-sweep":
      return (await import("./athleticsCases")).athleticsCases(CAPTURE_BODIES, stage?.athletics);
    case "martial":
      return (await import("./martialArtCases")).martialArtCases(undefined, stage?.martialArtCapture);
    case "martial-sweep":
      return (await import("./martialArtCases")).martialArtCases(CAPTURE_BODIES, stage?.martialArtCapture);
    case "team-ball":
      return (await import("./ballSportCases")).ballSportCases();
    case "team-ball-sweep":
      return (await import("./ballSportCases")).ballSportCases(CAPTURE_BODIES);
    case "baseball":
      return (await import("./baseballCases")).baseballCases();
    case "baseball-sweep":
      return (await import("./baseballCases")).baseballCases(CAPTURE_BODIES);
    case "racket":
      return (await import("./racketCases")).racketCases();
    case "racket-sweep":
      return (await import("./racketCases")).racketCases(CAPTURE_BODIES);
    default:
      return undefined;
  }
}

/** The feature cases the filter keeps, each played as the harness reaches it. */
function* featureCases(
  families: readonly IMotionFeatureFamily[],
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> {
  for (const { family, cases, failure } of families) {
    const name: string = `${family}-cases-cannot-be-listed`;
    if (failure !== undefined && (only === undefined || only(name)))
      yield refusedCapture(name, failure);
    for (const feature of cases)
      if (only === undefined || only(feature.name)) {
        const compiler = new AutoMovieCompiler();
        try {
          yield checkMotionFeatureCase(compiler, feature);
        } finally {
          compiler.close();
        }
      }
  }
}
