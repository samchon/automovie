import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { CAPTURE_BODIES } from "../internal/CAPTURE_BODIES";
import { captureFeatureCases } from "./captureFeatureCases";
import { listMotionFeatureFamilies } from "./feature/listMotionFeatureFamilies";

export namespace prepareMotionCaptureCases {
  /** Keep authored capture inputs distinct from similarly named feature cases. */
  export interface IStaging extends listMotionFeatureFamilies.IStaging {
    climbCapture?: Parameters<typeof import("./climbCases").climbCases>[1];
    diversityCapture?: Parameters<typeof import("./motionDiversityCases").motionDiversityCases>[1];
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
    case "throw-variation":
      return (await import("./throwVariationCases")).throwVariationCases(undefined, stage?.throw?.overarm);
    case "climb":
      return (await import("./climbCases")).climbCases(undefined, stage?.climbCapture);
    case "climb-sweep":
      return (await import("./climbCases")).climbCases(CAPTURE_BODIES, stage?.climbCapture);
    default:
      return undefined;
  }
}
