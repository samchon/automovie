import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPianoScore,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";

/*
 * Place the wrist for a voicing from the key centers and the performer's finger
 * lengths. The wrist averages individual press placements at the common
 * orientation, with its forward reach set by the digit that needs the wrist
 * closest to the keys.
 */
export function resolvePianoScoreVoicing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPianoScore>,
  frame: IAutoMovieRigidTransform,
  keys: readonly resolvePianoScoreVoicing.Key[],
  bend: IAutoMovieVector3,
): resolvePianoScoreVoicing.Voicing {
  const notes: resolvePianoScoreVoicing.Note[] = keys.map(
    ({
      score,
      key,
    }: resolvePianoScoreVoicing.Key): resolvePianoScoreVoicing.Note => {
      const site: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, key.frame.translation),
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(frame.rotation, key.frame.rotation),
        { x: 0, y: 1, z: 0 },
      );
      const dip: number = key.travel!;
      return {
        score,
        dip,
        normal,
        points: [site, AutoMovieEngineVector3.subtract(site, AutoMovieEngineVector3.scale(normal, dip))],
        digit:
          `${score.hand}${score.digit[0]!.toUpperCase()}${score.digit.slice(1)}` as AutoMovieHumanDigit,
      };
    },
  );
  const first: resolvePianoScoreVoicing.Note = notes[0]!;
  const score: IAutoMovieMotionHumanPianoScore.INote = first.score;
  const normal: IAutoMovieVector3 = first.normal;
  const site: IAutoMovieVector3 = mean(
    notes.map(
      (note: resolvePianoScoreVoicing.Note): IAutoMovieVector3 =>
        note.points[0],
    ),
  );
  const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanHand.pressFacing({
    side: score.hand,
    from: context.entry.posture.root,
    point: site,
    normal,
  });
  const hover: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "press.hover",
  }).value;
  const wristOf: ReturnType<typeof AutoMovieMotionHumanHand.preparePressWrist> =
    AutoMovieMotionHumanHand.preparePressWrist(context.body, {
      side: score.hand,
      rotation,
      hover,
    });
  const preferred: IAutoMovieVector3[] = notes.map(
    (note: resolvePianoScoreVoicing.Note): IAutoMovieVector3 =>
      wristOf({
        digit: `${note.score.digit}Tip`,
        point: note.points[0],
        normal: note.normal,
        travel: note.dip,
      }),
  );
  const average: IAutoMovieVector3 = mean(preferred);
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: score.hand === "left" ? 1 : -1,
      y: 0,
      z: 0,
    },
  );
  // The closest preferred position leaves room for the shortest extension.
  // A longer digit can flex to absorb its share of the lateral mismatch.
  const advance: number = Math.max(
    0,
    ...preferred.map((point: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(point, average), forward),
    ),
  );
  const arm: IAutoMovieHumanLimbGoal = {
    point: AutoMovieEngineVector3.addScaled(average, forward, advance),
    bend,
    rotation,
  };

  // Select idle angles against the first key plane. Each additional key
  // replaces only its playing digit with the straight seed for its own fit.
  const shape: IAutoMovieMotionHumanPosture["joints"] =
    AutoMovieMotionHumanHand.preparePressShape(context.body, {
      side: score.hand,
      hover,
    })({
      digit: `${score.digit}Tip`,
      wrist: { point: arm.point, rotation },
      point: first.points[0],
      normal,
    }).joints;
  if (notes.length > 1) {
    const seed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
      score.hand,
      "flat",
    );
    for (const bone of Object.keys(seed) as AutoMovieHumanoidBone[])
      if (
        notes.some(({ digit }: resolvePianoScoreVoicing.Note): boolean =>
          bone.startsWith(digit),
        )
      )
        shape[bone] = seed[bone]!;
  }
  return { score, notes, normal, arm, shape, ends: [{}, {}] };
}

/*
 * The key contacts, common arm placement and hand shapes read by pianoScore.
 */
export namespace resolvePianoScoreVoicing {
  /*
   * An authored note with its key validated by the score law.
   */
  export interface Key {
    /*
     * The authored key assignment and timing.
     */
    score: IAutoMovieMotionHumanPianoScore.INote;
    /*
     * The upright model's button with its local frame and positive travel.
     */
    key: IAutoMovieAffordance;
  }

  /*
   * One independently moving fingertip target.
   */
  export interface Note {
    /*
     * The score's key assignment and timing.
     */
    score: IAutoMovieMotionHumanPianoScore.INote;
    /*
     * The button's physical full travel in metres.
     */
    dip: number;
    /*
     * The button's outward surface normal in world coordinates.
     */
    normal: IAutoMovieVector3;
    /*
     * The button's unpressed and fully depressed contact points, in world
     * metres.
     */
    points: readonly [IAutoMovieVector3, IAutoMovieVector3];
    /*
     * The rig's pressing digit.
     */
    digit: AutoMovieHumanDigit;
  }

  /*
   * One or more co-timed key contacts on a hand.
   */
  export interface Voicing {
    /*
     * The first note supplies the shared hand and time interval.
     */
    score: IAutoMovieMotionHumanPianoScore.INote;
    /*
     * The distinct keys and digits pressed together.
     */
    notes: readonly Note[];
    /*
     * The first key's outward normal for hand transport.
     */
    normal: IAutoMovieVector3;
    /*
     * The common physical wrist goal.
     */
    arm: IAutoMovieHumanLimbGoal;
    /*
     * The pressing and idle digit seeds for the voicing.
     */
    shape: IAutoMovieMotionHumanPosture["joints"];
    /*
     * At-rest fitted hand shapes for the first contact and final release.
     */
    ends: [
      IAutoMovieMotionHumanPosture["joints"],
      IAutoMovieMotionHumanPosture["joints"],
    ];
  }
}

/*
 * The least-squares translation for a nonempty set of preferred placements.
 */
function mean(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    points.reduce(AutoMovieEngineVector3.add),
    1 / points.length,
  );
}
