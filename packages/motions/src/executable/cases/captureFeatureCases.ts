import { AutoMovieCompiler } from "@automovie/compiler";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./feature/IMotionFeatureCase";
import type { IMotionFeatureFamily } from "./feature/IMotionFeatureFamily";
import { checkMotionFeatureCase } from "./feature/checkMotionFeatureCase";
import { refusedCapture } from "./refusedCapture";

/**
 * Play the feature cases a capture name stands for, each as the harness reaches
 * it, once as declared or once for every body of the survey.
 *
 * A family that cannot be listed is a failed capture, and so is a name in the
 * set that no case has: a set never shrinks in silence.
 *
 * @param families The feature cases with their families.
 * @param names The names of the set, a trailing `*` for every name that starts
 *   so; every case when absent.
 * @param bodies The survey bodies; the declared ones when absent.
 * @param only The harness's name filter.
 */
export function* captureFeatureCases(
  families: readonly IMotionFeatureFamily[],
  names?: readonly string[],
  bodies?: readonly string[],
  only: (name: string) => boolean = () => true,
): Generator<IMotionCaptureCase> {
  for (const { family, failure } of families) {
    const name: string = `${family}-cases-cannot-be-listed`;
    if (failure !== undefined && only(name)) yield refusedCapture(name, failure);
  }
  const cases: readonly IMotionFeatureCase[] = families.flatMap((family) => family.cases);
  for (const pattern of names ?? ["*"]) {
    const chosen = cases.filter(({ name }) => pattern.endsWith("*") ? name.startsWith(pattern.slice(0, -1)) : name === pattern);
    if (chosen.length === 0) yield refusedCapture(`no-case-${pattern.replace("*", "")}`, new Error(`No feature case is named ${pattern}.`));
    for (const feature of chosen)
      for (const body of bodies ?? [undefined]) {
        const shown: IMotionFeatureCase = body === undefined ? feature : captureFeatureCases.embody(feature, body);
        if (!only(shown.name)) continue;
        const compiler = new AutoMovieCompiler();
        try {
          yield checkMotionFeatureCase(compiler, shown);
        } finally {
          compiler.close();
        }
      }
  }
}

export namespace captureFeatureCases {
  /** The feature cases each capture name plays. `<name>-sweep` plays them with every survey body. */
  export const SETS = {
    self: [
      "self-*", "touch-self-*", "touch-hand-on-heart*", "gesture-facepalm*", "gesture-neck-rub-*",
    ],
    affection: ["affection-*", "touch-partner-*", "touch-kiss-cheek", "touch-high-five-*"],
    "hand-face": [
      "hand-face-*", "dining-sip-*", "dining-eat-and-chew", "tech-phone-call*", "grooming-brush-teeth*", "grooming-comb*",
      "grooming-wash-face*", "face-read-*",
    ],
    grapple: ["clinch-*", "grappling-clinch-*", "grappling-restrain", "grappling-stage-*"],
    "stage-fight": [
      "stagefight-*", "grappling-grab", "grappling-hairPull*", "grappling-headlock-*", "clinch-mutual-choke",
      "blade-club*", "evade-*", "weapon-prop-cue", "scene-prop-cue-fall",
    ],
    dance: ["exercise-dance-*", "dance-*"],
    ball: ["sport-header", "sport-forehand", "sport-kick-ball", "sport-chest-trap", "sport-thigh-trap", "sport-golf-*"],
    athletics: [
      "sport-sprint-start", "sport-hammer-turn", "sport-hammer-throw", "sport-high-jump", "sport-step-vault", "sport-sliding-tackle",
      "sport-keeper-dive-*",
    ],
    baseball: ["sport-baseball-*"],
    martial: ["martial-*"],
    racket: ["sport-racket-*"],
    "team-ball": ["sport-ball-*", "court-*"],
    throw: ["throw-*", "catch-*"],
    "everyday-approach": ["gait-approach", "gait-confront*"],
    "everyday-look": ["gaze-look-*"],
    "everyday-gesture": ["gesture-*"],
    "everyday-rest": ["rest-*"],
    "everyday-seat": ["seated-shift-*", "seated-rise-*"],
    "everyday-bend": ["reach-low-*", "crouch-*"],
    "everyday-step": ["standing-step-over-*"],
    "everyday-brace": ["standing-brace-*"],
    "everyday-type": ["everyday-type-*"],
    "everyday-stance": ["everyday-stand", "everyday-sit", "everyday-seated-hold", "everyday-pat-*", "surface-wipe-*", "everyday-swipe-*", "everyday-lean-*", "everyday-head-tilt-*", "everyday-shift-weight-*", "reach-point-at"],
    "everyday-kneel": [
      "standing-take-a-knee-*", "standing-kneel-sit", "kneel-*", "transition-kneel-briefly", "transition-squat-sit",
    ],
    "everyday-seated": ["seated-mount-stool", "seated-ankle-over-knee", "seated-heel-bounce"],
    "everyday-conversation": ["talk-*"],
    tool: ["tool-*", "utensil-*"],
    climb: ["climb-*"],
    household: ["household-*", "housework-*", "task-*", "care-*"],
    "push-pull": ["push-pull-*"],
    "handling-grasp": ["handling-grasp", "handling-put-down-*"],
    variation: ["variation-*"],
    "throw-variation": ["variation-throw"],
    diversity: ["variation-*", "gaze-quiet-eye-*", "exercise-squat-*"],
  } as const satisfies Readonly<Record<string, readonly string[]>>;

  /**
   * The case played by another body: it takes the place of the average man, and
   * a performer who was declared as someone else stays that person.
   */
  export function embody(feature: IMotionFeatureCase, body: string): IMotionFeatureCase {
    function cast(performers: IMotionFeatureCase["performers"]): IMotionFeatureCase["performers"] {
      return performers.map((performer) => performer.body === "m-average" ? { ...performer, body } : performer);
    }
    // A property a case computes on reading stays unread here: its failure belongs to the play.
    return Object.defineProperties({} as IMotionFeatureCase, {
      ...Object.getOwnPropertyDescriptors(feature),
      name: { value: `${feature.name}-${body}`, enumerable: true },
      seed: { value: feature.seed ?? feature.name, enumerable: true },
      performers: { get: () => cast(feature.performers), enumerable: true },
      placement: {
        get(): IMotionFeatureCase["placement"] {
          const placement = feature.placement;
          return placement === undefined ? undefined : {
            ...placement,
            place(point) {
              const { performers, ...placed } = placement.place(point);
              return performers === undefined ? placed : { ...placed, performers: cast(performers) };
            },
          };
        },
        enumerable: true,
      },
    });
  }
}
