import { HUMAN_CAPTURE_FACES } from "./HUMAN_CAPTURE_FACES";
import { HUMAN_CAPTURE_STANCES } from "./HUMAN_CAPTURE_STANCES";
import { HUMAN_CAPTURE_TOUCHES } from "./HUMAN_CAPTURE_TOUCHES";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";
import type { IHumanCaptureSurveyed } from "./IHumanCaptureSurveyed";
import { faceHumanCaptureAction } from "./faceHumanCaptureAction";
import { listHumanCaptureExpressionActions } from "./listHumanCaptureExpressionActions";
import { listHumanCaptureMouthActions } from "./listHumanCaptureMouthActions";
import { listHumanCaptureTongueActions } from "./listHumanCaptureTongueActions";
import { listHumanMovedRegions } from "./listHumanMovedRegions";
import { listHumanUndrivenTargets } from "./listHumanUndrivenTargets";
import type { HumanCapturePoseName } from "./prepareHumanCapturePoses";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";
import { listHumanPhraseActions } from "./viseme/listHumanPhraseActions";
import { prepareHumanCapturePhrase } from "./viseme/prepareHumanCapturePhrase";

/** The views of a face, and of a mouth in it. */
const FACE_VIEWS: readonly string[] = ["front", "front-right", "right", "left", "front-below", "front-above"];

/** The views once round a standing figure. */
const ROUND: readonly string[] = ["front", "front-right", "right", "back-right", "back", "back-left", "left", "front-left"];

const FIGURE: readonly HumanCapturePoseName[] = [
  "neutral", "standing", "t-pose", "arms-overhead", "arms-behind-back", "arms-forward-twisted", "elbows-flexed", "forearms-twisted",
  "deep-squat", "seated", "wide-split", "lunge", "spine-bent-twisted", "spine-arched", "fist-and-spread",
  "head-turned-jaw-open", "sprint",
];

const REPORT: readonly HumanCapturePoseName[] = [
  "neutral", "t-pose", "arm-overhead-flexion", "arm-forward", "elbow-full-flexion", "arms-behind-back",
  "arms-forward-twisted", "forearms-twisted", "spine-side-bend", "spine-bent-twisted", "spine-arched", "seated",
  "hip-abduction", "knee-full-flexion", "sprint",
];

const BENT_HIPS: readonly HumanCapturePoseName[] = ["neutral", "hips-bent-slightly", "hips-bent-square", "hips-bent-deeply"];

/** The names of the graded stances of one joint. */
const graded = (bone: string): string[] => Object.keys(HUMAN_CAPTURE_STANCES).filter((name) => name.startsWith(`${bone}.`));

const group = (
  { pose }: IHumanCaptureSurveyed,
  poses: readonly string[],
  of: IHumanCaptureGroup["of"],
  from?: readonly string[],
): IHumanCaptureGroup => ({ actions: poses.map(pose), of, ...(from && { from }) });

/** Every named pose, then each joint alone at its limits and halfway to them. */
const bodyActions = ({ prepared, pose }: IHumanCaptureSurveyed): IHumanCaptureAction[] => [
  ...[...Object.keys(HUMAN_CAPTURE_STANCES), ...Object.keys(HUMAN_CAPTURE_TOUCHES)].map(pose),
  ...sweepHumanCaptureJoints(prepared.model.rig!).map(pose),
];

/** The expression moves nothing but the head, so one view of the whole figure shows that the rest is still. */
const faceGroups = (actions: readonly IHumanCaptureAction[], of: "face" | "mouth"): IHumanCaptureGroup[] => [
  { actions, of: [of], from: FACE_VIEWS },
  { actions, of: ["body"], from: ["front"] },
];

/** The ten dressing views retain their frame numbers in the finished survey. */
const listUnderwear = (person: IHumanCaptureSurveyed): IHumanCaptureGroup[] => [
  group(person, ["neutral"], ["body"], ["front", "back", "front-right", "back-right"]),
  group(person, ["seated", "sprint"], ["body"], ["front-right", "right", "back-right"]),
];

const listReport = (person: IHumanCaptureSurveyed): IHumanCaptureGroup[] => [
  group(person, REPORT, ["body"], ["front", "front-right"]),
  group(person, ["fist", "hand-spread"], ["hand"], ["right"]),
  {
    actions: [person.pose("neutral"), ...Object.entries(HUMAN_CAPTURE_FACES).map(([name, weights]) =>
      faceHumanCaptureAction(name, weights, person.pose("neutral").pose))],
    of: ["face"], from: ["front"],
  },
];

const PHRASE: ReturnType<typeof prepareHumanCapturePhrase> = prepareHumanCapturePhrase();

/**
 * What each capture subject shows of a person: data for `buildHumanCaptureSurvey`,
 * which knows no pose, no view and no person of its own.
 */
export const HUMAN_CAPTURE_SURVEYS = {
  mannequin: { list: (person) => [group(person, ["standing"], ["figure"], ROUND)] },
  "pose-matrix": { list: (person) => [group(person, FIGURE, ["body"], ["front-left"])] },
  "pose-closeups": {
    list: (person) => [
      group(person, ["t-pose", "arms-overhead"], ["shoulder", "axilla"]),
      group(person, ["elbows-flexed"], ["elbow"]),
      group(person, ["forearms-twisted"], ["wrist", "left-wrist"]),
      group(person, ["fist-and-spread"], ["hand", "left-hand"]),
      group(person, ["spine-bent-twisted", "spine-arched"], ["spine", "neck"]),
      group(person, ["head-turned-jaw-open"], ["face", "neck"]),
      group(person, ["deep-squat"], ["hip", "knee"]),
      group(person, ["seated", "wide-split"], ["groin"]),
      group(person, ["lunge"], ["left-knee", "left-ankle", "left-foot"]),
    ],
  },
  "body-matrix": { list: (person) => [{ actions: bodyActions(person), of: ["body"] }] },
  "body-closeups": { list: (person) => listHumanMovedRegions(bodyActions(person)) },
  abduction: {
    list: (person) => [group(person, ["neutral", ...graded("rightUpperArm"), "arm-overhead-abduction"], ["body"], ["front"])],
  },
  "arm-closeups": {
    list: (person) => [
      group(person, ["neutral", "elbow-full-flexion", "forearm-pronated", "forearm-supinated"], ["elbow"], ["right", "back-right"]),
      group(person, ["neutral", "wrist-flexion", "wrist-extension", "wrist-radial", "wrist-ulnar"], ["wrist"], ["right", "above"]),
      group(person, [
        "neutral", "fist", "hand-spread", "thumb-opposition",
        "finger-curl-index", "finger-curl-middle", "finger-curl-ring", "finger-curl-little",
      ], ["hand"], ["right", "below"]),
      group(person, ["neutral", "arms-abducted-twisted", "arms-overhead-twisted"], ["axilla", "left-axilla"]),
    ],
  },
  "leg-closeups": {
    list: (person) => [
      group(person, ["neutral", ...graded("LowerLeg"), ...BENT_HIPS], ["knee", "left-knee"]),
      group(person, ["neutral", ...graded("Foot")], ["ankle", "left-ankle"]),
      group(person, ["neutral", ...graded("Toes")], ["foot", "left-foot"]),
      group(person, BENT_HIPS, ["groin"], ["back"]),
    ],
  },
  "hip-flexion": { list: (person) => [group(person, BENT_HIPS, ["body"], ["front", "right"])] },
  "blink-matrix": {
    list: () => faceGroups(listHumanCaptureExpressionActions([], "blink"), "face"),
  },
  "expression-matrix": {
    list: ({ prepared }) =>
      faceGroups(listHumanCaptureExpressionActions(listHumanUndrivenTargets(prepared.model)), "face"),
  },
  "mouth-matrix": { list: ({ prepared }) => faceGroups(listHumanCaptureMouthActions(prepared), "mouth") },
  "tongue-matrix": {
    list: ({ prepared }) => [{ actions: listHumanCaptureTongueActions(prepared), of: ["tongue"], from: ["front", "front-above"] }],
  },
  "combined-matrix": {
    fps: PHRASE.fps,
    list: ({ pose }) => {
      const faced = (name: string, stance: HumanCapturePoseName, weights: Readonly<Record<string, number>>): IHumanCaptureAction =>
        faceHumanCaptureAction(name, weights, pose(stance).pose);
      const stills: IHumanCaptureAction[] = [
        faced("smiling squat", "deep-squat", HUMAN_CAPTURE_FACES.happy!),
        faced("open jaw chin to chest", "chin-to-chest", { jawOpen: 1 }),
        faced("tilted head blink", "neck-side-bend", HUMAN_CAPTURE_FACES.blink!),
      ];
      const lines: IHumanCaptureAction[][] = (["arm-across-chest", "arm-overhead-abduction"] as const).map((name) =>
        listHumanPhraseActions(PHRASE, `${name} phrase`, pose(name).pose));
      return [
        { actions: stills, of: ["body"] },
        { actions: stills, of: ["face"], from: FACE_VIEWS },
        ...lines.flatMap((actions): IHumanCaptureGroup[] => [
          { actions, of: ["body"], from: ["front", "right"], clip: true },
          { actions, of: ["face"], from: FACE_VIEWS, clip: true },
        ]),
        // Speech holds the body, so its first frame shows every region that the pose moves.
        ...listHumanMovedRegions([...stills, ...lines.map(([first]) => first!)]),
      ];
    },
  },
  report: { list: listReport },
  "report-dressed": { list: listReport },
  dressed: { list: listReport },
  underwear: { list: listUnderwear },
  sports: {
    list: (person) => [
      ...listUnderwear(person),
      group(person, ["neutral"], ["body"], ["left", "right"]),
      ...["seated", "sprint"].flatMap((action) => [
        group(person, [action], ["hip"], ["front-right", "right"]),
        group(person, [action], ["left-hip"], ["front-left", "left"]),
      ]),
      group(person, ["sprint"], ["axilla"], ["front-right", "right"]),
      group(person, ["sprint"], ["left-axilla"], ["front-left", "left"]),
      group(person, ["neutral", "neck-rotation"], ["face"], ["front", "front-right", "front-left"]),
    ],
  },
  outfit: {
    list: (person) => [
      group(person, ["neutral"], ["body"], ["front", "front-left", "left", "back"]),
      group(person, ["neutral"], [{ name: "collar", joints: ["neck"], from: ["front", "front-left", "back"] }]),
      group(person, ["neutral"], [{ name: "waist", bones: ["hips", "spine"], from: ["front", "front-left"] }]),
    ],
  },
} as const satisfies Readonly<Record<string, {
  /** Pictures per second, 1 unless speech is among them. */
  readonly fps?: number;
  readonly list: (person: IHumanCaptureSurveyed) => readonly IHumanCaptureGroup[];
}>>;
