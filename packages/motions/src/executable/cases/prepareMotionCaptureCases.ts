import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { CAPTURE_BODIES } from "../internal/CAPTURE_BODIES";
import { captureFeatureCases } from "./captureFeatureCases";
import { refusedCapture } from "./refusedCapture";
import { listMotionFeatureFamilies } from "./feature/listMotionFeatureFamilies";

export namespace prepareMotionCaptureCases {
  /** Keep authored capture inputs distinct from similarly named feature cases. */
  export interface IStaging extends listMotionFeatureFamilies.IStaging {
    everydayCapture?: Parameters<typeof import("./everydayCases").everydayCases>[4];
    householdPlacement?: import("./householdPlacementCases").householdPlacementCases.Placements;
    householdCapture?: Omit<import("./householdCases").householdCases.IStage, "placement">;
    toolCapture?: Parameters<typeof import("./toolCases").toolCases>[2];
    pushPullCapture?: Parameters<typeof import("./pushPullCases").pushPullCases>[2];
    climbCapture?: Parameters<typeof import("./climbCases").climbCases>[1];
    baseballCapture?: Parameters<typeof import("./baseballCases").baseballCases>[1];
    ballSportCapture?: Parameters<typeof import("./ballSportCases").ballSportCases>[1];
    racketCapture?: Parameters<typeof import("./racketCases").racketCases>[1];
    diversityCapture?: Parameters<typeof import("./motionDiversityCases").motionDiversityCases>[1];
    crossing?: Parameters<typeof import("./everydayStepCases").everydayStepCases>[1];
    lookTiming?: Parameters<typeof import("./everydayLookCases").everydayLookCases>[1];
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
  const sweep: boolean = name.endsWith("-sweep");
  const set: string = sweep ? name.slice(0, -"-sweep".length) : name;
  const sets: Readonly<Record<string, readonly string[]>> = captureFeatureCases.SETS;
  if (set === "feature" || Object.hasOwn(sets, set))
    return captureFeatureCases(await listMotionFeatureFamilies(stage), sets[set], sweep ? CAPTURE_BODIES : undefined, only);
  switch (name) {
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
      return (await import("./everydayCases")).everydayCases("approach", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-look":
      return (await import("./everydayLookCases")).everydayLookCases(undefined, stage?.lookTiming);
    case "everyday-gesture":
      return (await import("./everydayCases")).everydayCases("gesture", undefined, only, stage?.crossing, stage?.everydayCapture);
    case "everyday-rest":
      return (await import("./everydayCases")).everydayCases("rest", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-seat":
      return (await import("./everydayCases")).everydayCases("seat", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-bend":
      return (await import("./everydayCases")).everydayCases("bend", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-step":
      return (await import("./everydayStepCases")).everydayStepCases(undefined, stage?.crossing);
    case "everyday-brace":
      return (await import("./everydayCases")).everydayCases("brace", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-type":
      return (await import("./everydayCases")).everydayCases("type", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-approach-sweep":
      return (await import("./everydayCases")).everydayCases("approach", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-look-sweep":
      return (await import("./everydayLookCases")).everydayLookCases(CAPTURE_BODIES, stage?.lookTiming);
    case "everyday-gesture-sweep":
      return (await import("./everydayCases")).everydayCases("gesture", CAPTURE_BODIES, only, stage?.crossing, stage?.everydayCapture);
    case "everyday-rest-sweep":
      return (await import("./everydayCases")).everydayCases("rest", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-seat-sweep":
      return (await import("./everydayCases")).everydayCases("seat", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-bend-sweep":
      return (await import("./everydayCases")).everydayCases("bend", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-step-sweep":
      return (await import("./everydayStepCases")).everydayStepCases(CAPTURE_BODIES, stage?.crossing);
    case "everyday-brace-sweep":
      return (await import("./everydayCases")).everydayCases("brace", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-type-sweep":
      return (await import("./everydayCases")).everydayCases("type", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-stance":
      return (await import("./everydayCases")).everydayCases("stance", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-kneel":
      return (await import("./everydayCases")).everydayCases("kneel", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-seated":
      return (await import("./everydayCases")).everydayCases("seated", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-conversation":
      return (await import("./everydayCases")).everydayCases("conversation", undefined, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-stance-sweep":
      return (await import("./everydayCases")).everydayCases("stance", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-kneel-sweep":
      return (await import("./everydayCases")).everydayCases("kneel", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-seated-sweep":
      return (await import("./everydayCases")).everydayCases("seated", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "everyday-conversation-sweep":
      return (await import("./everydayCases")).everydayCases("conversation", CAPTURE_BODIES, undefined, stage?.crossing, stage?.everydayCapture);
    case "reaction":
      return (await import("./reactionCases")).reactionCases();
    case "reaction-sweep":
      return (await import("./reactionCases")).reactionCases(CAPTURE_BODIES);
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
      return (await import("./motionDiversityCases")).motionDiversityCases(only, stage?.diversityCapture);
    case "throw":
      return (await import("./throwCases")).throwCases(undefined, stage?.throwCapture);
    case "throw-sweep":
      return (await import("./throwCases")).throwCases(CAPTURE_BODIES, stage?.throwCapture);
    case "throw-variation":
      return (await import("./throwVariationCases")).throwVariationCases(undefined, stage?.throwVariation);
    case "climb":
      return (await import("./climbCases")).climbCases(undefined, stage?.climbCapture);
    case "climb-sweep":
      return (await import("./climbCases")).climbCases(CAPTURE_BODIES, stage?.climbCapture);
    case "ball":
      return (await import("./ballStrikeCases")).ballStrikeCases(undefined, stage?.ballEquipment);
    case "ball-sweep":
      return (await import("./ballStrikeCases")).ballStrikeCases(CAPTURE_BODIES, stage?.ballEquipment);
    case "tool":
      return (await import("./toolCases")).toolCases(undefined, only, stage?.toolCapture);
    case "tool-sweep":
      return (await import("./toolCases")).toolCases(CAPTURE_BODIES, only, stage?.toolCapture);
    case "household":
    case "household-sweep": {
      const bodies = name === "household" ? undefined : CAPTURE_BODIES;
      const { householdPlacementCases } = await import("./householdPlacementCases");
      const placements = householdPlacementCases(bodies, only, stage?.householdPlacement);
      const others = await import("./householdCases")
        .then(({ householdCases }) => householdCases.other(bodies, only, stage?.householdCapture))
        .catch((error: unknown) => [refusedCapture(`${name}-work-and-care`, error)]);
      return (function* () {
        yield* placements;
        yield* others;
      })();
    }
    case "push-pull":
      return (await import("./pushPullCases")).pushPullCases(undefined, only, stage?.pushPullCapture);
    case "push-pull-sweep":
      return (await import("./pushPullCases")).pushPullCases(CAPTURE_BODIES, only, stage?.pushPullCapture);
    case "athletics":
      return (await import("./athleticsCases")).athleticsCases(undefined, stage?.athletics);
    case "athletics-sweep":
      return (await import("./athleticsCases")).athleticsCases(CAPTURE_BODIES, stage?.athletics);
    case "martial":
      return (await import("./martialArtCases")).martialArtCases(undefined, stage?.martialArtCapture);
    case "martial-sweep":
      return (await import("./martialArtCases")).martialArtCases(CAPTURE_BODIES, stage?.martialArtCapture);
    case "team-ball":
      return (await import("./ballSportCases")).ballSportCases(undefined, stage?.ballSportCapture);
    case "team-ball-sweep":
      return (await import("./ballSportCases")).ballSportCases(CAPTURE_BODIES, stage?.ballSportCapture);
    case "baseball":
      return (await import("./baseballCases")).baseballCases(undefined, stage?.baseballCapture);
    case "baseball-sweep":
      return (await import("./baseballCases")).baseballCases(CAPTURE_BODIES, stage?.baseballCapture);
    case "racket":
      return (await import("./racketCases")).racketCases(undefined, stage?.racketCapture);
    case "racket-sweep":
      return (await import("./racketCases")).racketCases(CAPTURE_BODIES, stage?.racketCapture);
    default:
      return undefined;
  }
}
