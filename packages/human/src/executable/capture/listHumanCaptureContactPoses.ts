import type {
  IAutoMovieBlendshapeChannel,
  AutoMovieHumanoidBone,
  AutoMovieViseme,
} from "@automovie/interface";

import type { IHumanSelfContactDeclaration } from "../../internal/self-contact/IHumanSelfContactDeclaration";
import { AutoMovieHumanSounds } from "../../skeleton/rig/AutoMovieHumanSounds";
import type { IHumanCaptureContactPose } from "./IHumanCaptureContactPose";
import type { IHumanCaptureRegion } from "./IHumanCaptureRegion";
import type { IHumanCaptureSurveyed } from "./IHumanCaptureSurveyed";
import type { HumanCapturePoseName } from "./prepareHumanCapturePoses";
import { HUMAN_CAPTURE_VISEMES } from "./viseme/HUMAN_CAPTURE_VISEMES";

/**
 * List the poses of the contact matrix (#5093): neutral, the arms adducted,
 * the elbow and the knee in deep flexion, a deep squat, seated with the
 * thighs together, the legs crossed, the arm across the chest, the hand on
 * the cheek, the chin to the chest, the jaw closed and open, a full blink and
 * each sound of speech, including silence at rest.
 *
 * Every pose declares the contacts of rest as touches: the lips on each
 * other, the lid margins over the globes, the tongue on the teeth, the gums
 * and the lining, and the teeth on each other. A flexion contact is a press
 * of the regions the flexion folds together: the forearm on the upper arm,
 * the calf on the thigh, the thigh on the abdomen, the chin on the neck and
 * chest, and the arm on the torso in adduction. Contacts between limbs or of
 * the hand on the face are touches, which no crossing satisfies.
 */
export function listHumanCaptureContactPoses(
  { prepared: { skeleton }, pose }: IHumanCaptureSurveyed,
): IHumanCaptureContactPose[] {
  const touch = (a: string, b: string): IHumanSelfContactDeclaration => ({ regions: [a, b], kind: "touch" });
  const press = (a: string, b: string): IHumanSelfContactDeclaration => ({ regions: [a, b], kind: "press" });
  const rest: IHumanSelfContactDeclaration[] = [
    touch("head", "jaw"),
    touch("head", "lining"),
    touch("jaw", "lining"),
    touch("lining", "lining"),
    touch("head", "head"),
    touch("head", "eye.globe"),
    touch("head", "eye.globe.mirror"),
    ...["mouth.teeth.upper", "mouth.teeth.lower", "mouth.gum.upper", "mouth.gum.lower", "lining"].map((region) => touch("mouth.tongue", region)),
    touch("mouth.teeth.upper", "mouth.teeth.lower"),
  ];
  type Side = "left" | "right";
  const elbow = (side: Side): IHumanSelfContactDeclaration[] => [press(`${side}LowerArm`, `${side}UpperArm`)];
  const knee = (side: Side): IHumanSelfContactDeclaration[] => [press(`${side}LowerLeg`, `${side}UpperLeg`)];
  const hip = (side: Side): IHumanSelfContactDeclaration[] => ["hips", "spine"].map((region) => press(`${side}UpperLeg`, region));
  const adduction = (side: Side): IHumanSelfContactDeclaration[] =>
    ["chest", "upperChest", "spine", `${side}Shoulder`].map((region) => press(`${side}UpperArm`, region));
  const both = (make: (side: Side) => IHumanSelfContactDeclaration[]): IHumanSelfContactDeclaration[] => [...make("left"), ...make("right")];
  const legs: IHumanSelfContactDeclaration[] = ["UpperLeg", "LowerLeg"].flatMap((left) =>
    ["UpperLeg", "LowerLeg"].map((right) => touch(`left${left}`, `right${right}`)));
  const hand: string[] = skeleton.bones.map(({ bone }): string => bone)
    .filter((bone) => /^right(?:Hand|Thumb|Index|Middle|Ring|Little)/u.test(bone));
  const laid = (regions: readonly string[]): IHumanSelfContactDeclaration[] =>
    regions.flatMap((region) => hand.map((part) => touch(part, region)));

  const stand = (
    name: HumanCapturePoseName,
    declarations: readonly IHumanSelfContactDeclaration[],
    shown: "neck" | IHumanCaptureRegion,
    from: readonly string[],
  ): IHumanCaptureContactPose => ({ action: pose(name), declarations: [...rest, ...declarations], of: [shown], from });
  const region = (name: string, ...bones: AutoMovieHumanoidBone[]): IHumanCaptureRegion => ({ name, bones, from: [] });
  const lower: IHumanCaptureRegion = region("legs", "hips", "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg");
  const face = (
    name: string,
    channels: Readonly<Partial<Record<IAutoMovieBlendshapeChannel["channel"], number>>>,
    declarations: readonly IHumanSelfContactDeclaration[] = [],
  ): IHumanCaptureContactPose => ({
    action: {
      name,
      sample: {
        ...pose("neutral").sample,
        expression: {
          preset: "neutral", intensity: 1,
          blendshapes: Object.entries(channels).map(([channel, weight]) => ({ channel: channel as IAutoMovieBlendshapeChannel["channel"], weight })),
        },
      },
    },
    declarations: [...rest, ...declarations],
    of: ["face"], from: ["front", "front-right", "right"],
  });

  return [
    { action: pose("neutral"), declarations: rest, of: ["body"], from: ["front", "right"] },
    // Kapandji, The Shoulder, Fig. 4. The trunk stops frontal adduction
    // at anatomical neutral. Further adduction requires flexion or extension.
    // https://graphics.cs.cmu.edu/nsp/course/16899-s16/papers/Kapandji.pdf
    stand("arms-adducted", both(adduction), region("torso", "chest", "upperChest", "leftUpperArm", "rightUpperArm"), ["front", "front-right", "back-right"]),
    stand("elbow-full-flexion", elbow("right"), region("arms", "rightUpperArm", "rightLowerArm", "rightHand", "rightIndexDistal", "rightMiddleDistal", "jaw", "leftUpperArm"), ["front", "right", "front-right"]),
    stand("knee-raised-flexion", [...knee("right"), ...hip("right")], region("leg", "rightUpperLeg", "rightLowerLeg"), ["right", "front-right", "below"]),
    stand("deep-squat", [...both(knee), ...both(hip)], lower, ["right", "front-right", "front"]),
    stand("seated-thighs-together", [...legs, ...both(hip)], lower, ["front", "front-right", "below"]),
    stand("legs-crossed", [...legs, ...both(hip)], lower, ["front", "front-right", "right"]),
    stand("arm-across-chest", [
      ...adduction("right"),
      ...["chest", "upperChest", "leftShoulder", "leftUpperArm"].map((on) => touch("rightLowerArm", on)),
      ...laid(["chest", "upperChest", "leftShoulder", "leftUpperArm"]),
    ], region("reach", "upperChest", "rightUpperArm", "rightLowerArm", "rightHand", "rightMiddleDistal", "leftUpperArm"), ["front", "front-left", "front-right"]),
    stand("hand-on-cheek", [...elbow("right"), ...laid(["head", "jaw"])], region("cheek", "head", "jaw", "rightHand"), ["front", "front-right", "right"]),
    stand("chin-to-chest", ["head", "jaw"].flatMap((chin) => [press(chin, "neck"), press(chin, "upperChest")]), "neck", ["right", "front-right", "front"]),
    face("jaw-closed", {}),
    face("jaw-open", { jawOpen: 1 }),
    face("full-blink", { eyeBlinkLeft: 1, eyeBlinkRight: 1 }),
    ...HUMAN_CAPTURE_VISEMES.map((sound: AutoMovieViseme): IHumanCaptureContactPose => face(
      `viseme_${sound}`,
      Object.fromEntries(AutoMovieHumanSounds[sound].map(({ of, value }) => [of, value])),
      sound === "FF" ? [touch("lining", "mouth.teeth.upper"), touch("jaw", "mouth.teeth.upper")] : [],
    )),
  ];
}
