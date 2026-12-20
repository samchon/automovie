import { AutoMovieCompiler } from "@automovie/compiler";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import { affectionCases } from "./affectionCases";
import { athleticsCases } from "./athleticsCases";
import { ballSportCases } from "./ballSportCases";
import { ballStrikeCases } from "./ballStrikeCases";
import { baseballCases } from "./baseballCases";
import { climbCases } from "./climbCases";
import { colliderCases } from "./colliderCases";
import { danceCases } from "./danceCases";
import { everydayCases } from "./everydayCases";
import { galleryCases } from "./galleryCases";
import { grappleCases } from "./grappleCases";
import { handToFaceCases } from "./handToFaceCases";
import { handlingCases } from "./handlingCases";
import { householdCases } from "./householdCases";
import { martialArtCases } from "./martialArtCases";
import { motionDiversityCases } from "./motionDiversityCases";
import { pushPullCases } from "./pushPullCases";
import { racketCases } from "./racketCases";
import { reactionCases } from "./reactionCases";
import { selfCases } from "./selfCases";
import { stageFightCases } from "./stageFightCases";
import { standCases } from "./standCases";
import { strikingCases } from "./strikingCases";
import { throwCases } from "./throwCases";
import { throwVariationCases } from "./throwVariationCases";
import { toolCases } from "./toolCases";
import { variationCases } from "./variationCases";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { checkMotionFeatureCase } from "./feature/checkMotionFeatureCase";
import { listMotionFeatureFamilies } from "./feature/listMotionFeatureFamilies";

/*
 * The captures one name stands for, or none for an unknown name: a sweep or a
 * proficiency fan expands into several. It may read the harness's name filter
 * and skip building the cases it rejects; the harness filters again.
 */
export function prepareMotionCaptureCases(
  name: string,
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> | undefined {
  switch (name) {
    case "feature":
      return featureCases(only);
    case "gallery":
      return galleryCases().filter(
        (c: IMotionCaptureCase): boolean => c.name === "gallery",
      );
    case "bodies":
      return galleryCases().filter(
        (c: IMotionCaptureCase): boolean => c.name === "bodies",
      );
    case "colliders":
      return colliderCases(MotionBodies.SWEEP, only);
    case "stand":
      return standCases();
    case "stand-sweep":
      return standCases(MotionBodies.SWEEP, "stand-sweep");
    case "everyday-approach":
      return everydayCases("approach");
    case "everyday-look":
      return everydayCases("look");
    case "everyday-gesture":
      return everydayCases("gesture", undefined, only);
    case "everyday-rest":
      return everydayCases("rest");
    case "everyday-seat":
      return everydayCases("seat");
    case "everyday-bend":
      return everydayCases("bend");
    case "everyday-step":
      return everydayCases("step");
    case "everyday-brace":
      return everydayCases("brace");
    case "everyday-type":
      return everydayCases("type");
    case "everyday-approach-sweep":
      return everydayCases("approach", MotionBodies.SWEEP);
    case "everyday-look-sweep":
      return everydayCases("look", MotionBodies.SWEEP);
    case "everyday-gesture-sweep":
      return everydayCases("gesture", MotionBodies.SWEEP, only);
    case "everyday-rest-sweep":
      return everydayCases("rest", MotionBodies.SWEEP);
    case "everyday-seat-sweep":
      return everydayCases("seat", MotionBodies.SWEEP);
    case "everyday-bend-sweep":
      return everydayCases("bend", MotionBodies.SWEEP);
    case "everyday-step-sweep":
      return everydayCases("step", MotionBodies.SWEEP);
    case "everyday-brace-sweep":
      return everydayCases("brace", MotionBodies.SWEEP);
    case "everyday-type-sweep":
      return everydayCases("type", MotionBodies.SWEEP);
    case "everyday-stance":
      return everydayCases("stance");
    case "everyday-kneel":
      return everydayCases("kneel");
    case "everyday-seated":
      return everydayCases("seated");
    case "everyday-conversation":
      return everydayCases("conversation");
    case "everyday-stance-sweep":
      return everydayCases("stance", MotionBodies.SWEEP);
    case "everyday-kneel-sweep":
      return everydayCases("kneel", MotionBodies.SWEEP);
    case "everyday-seated-sweep":
      return everydayCases("seated", MotionBodies.SWEEP);
    case "everyday-conversation-sweep":
      return everydayCases("conversation", MotionBodies.SWEEP);
    case "reaction":
      return reactionCases();
    case "reaction-sweep":
      return reactionCases(MotionBodies.SWEEP);
    case "handling-grasp":
      return handlingCases("grasp", undefined, only);
    case "handling-grasp-sweep":
      return handlingCases("grasp", MotionBodies.SWEEP, only);
    case "striking":
      return strikingCases(undefined, only);
    case "striking-jab-cover":
      return strikingCases("striking-jab-cover", only);
    case "striking-observed-cover":
      return strikingCases("striking-observed-cover", only);
    case "striking-crosses":
      return strikingCases("striking-crosses", only);
    case "striking-kicks":
      return strikingCases("striking-kicks", only);
    case "striking-redirect":
      return strikingCases("striking-redirect", only);
    case "striking-fooled":
      return strikingCases("striking-fooled", only);
    case "striking-check":
      return strikingCases("striking-check", only);
    case "striking-knee":
      return strikingCases("striking-knee", only);
    case "striking-air":
      return strikingCases("striking-air", only);
    case "variation":
      return variationCases(only);
    case "diversity":
      return motionDiversityCases(only);
    case "hand-face":
      return handToFaceCases();
    case "hand-face-sweep":
      return handToFaceCases(MotionBodies.SWEEP);
    case "throw":
      return throwCases();
    case "throw-sweep":
      return throwCases(MotionBodies.SWEEP);
    case "throw-variation":
      return throwVariationCases();
    case "climb":
      return climbCases();
    case "climb-sweep":
      return climbCases(MotionBodies.SWEEP);
    case "grapple":
      return grappleCases();
    case "grapple-sweep":
      return grappleCases(MotionBodies.SWEEP);
    case "stage-fight":
      return stageFightCases();
    case "stage-fight-sweep":
      return stageFightCases(MotionBodies.SWEEP);
    case "ball":
      return ballStrikeCases();
    case "ball-sweep":
      return ballStrikeCases(MotionBodies.SWEEP);
    case "tool":
      return toolCases(undefined, only);
    case "tool-sweep":
      return toolCases(MotionBodies.SWEEP, only);
    case "household":
      return householdCases(undefined, only);
    case "household-sweep":
      return householdCases(MotionBodies.SWEEP, only);
    case "push-pull":
      return pushPullCases(undefined, only);
    case "push-pull-sweep":
      return pushPullCases(MotionBodies.SWEEP, only);
    case "affection":
      return affectionCases();
    case "affection-sweep":
      return affectionCases(MotionBodies.SWEEP);
    case "self":
      return selfCases();
    case "self-sweep":
      return selfCases(MotionBodies.SWEEP);
    case "dance":
      return danceCases();
    case "dance-sweep":
      return danceCases(MotionBodies.SWEEP);
    case "athletics":
      return athleticsCases();
    case "athletics-sweep":
      return athleticsCases(MotionBodies.SWEEP);
    case "martial":
      return martialArtCases();
    case "martial-sweep":
      return martialArtCases(MotionBodies.SWEEP);
    case "team-ball":
      return ballSportCases();
    case "team-ball-sweep":
      return ballSportCases(MotionBodies.SWEEP);
    case "baseball":
      return baseballCases();
    case "baseball-sweep":
      return baseballCases(MotionBodies.SWEEP);
    case "racket":
      return racketCases();
    case "racket-sweep":
      return racketCases(MotionBodies.SWEEP);
    default:
      return undefined;
  }
}

/** The feature cases the filter keeps, each played as the harness reaches it. */
function* featureCases(
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> {
  for (const { family, cases, failure } of listMotionFeatureFamilies()) {
    const name: string = `${family}-cases-cannot-be-listed`;
    if (failure !== undefined && (only === undefined || only(name)))
      yield FamilyCaseKit.refused(name, failure);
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
