import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPlayChange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGestureTemplates as Gesture } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureTemplates";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A nod bends the head forward and a shake turns it to either side, as often as
 * asked, each repetition by the share the last one kept, and both cross the
 * entered attitude between. The eyes stay on their target through both. A lifted
 * chin holds until it returns, with the brows up. Each plays over a stand that
 * keeps both feet planted.
 */
export function headGestureFeatures(): readonly IMotionFeatureCase[] {
  const { affirmative, slowThoughtful, emphatic } = Gesture.NODS;
  const { plain } = Gesture.HEAD_SHAKES;
  const { greeting } = Gesture.CHIN_LIFTS;
  return [
    {
      name: "head-gesture-nod",
      location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 28, column: 7 },
      performers: [PERFORMER],
      composition: STANDING.over({
        id: "gesture",
        location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 31, column: 29 },
        ...AutoMovieMotionHumanChain.modify(Gesture.nod(affirmative), { gaze: WATCH }),
      }),
      promises: [
        ORDER,
        bends("head", "flexion", stroke(1 / 4), affirmative.swing.head),
        bends("neck", "flexion", stroke(1 / 4), affirmative.swing.neck),
        bends("head", "flexion", stroke(1 / 2), 0),
        bends("head", "flexion", stroke(3 / 4), affirmative.swing.head * affirmative.keep),
        bends("head", "flexion", stroke(1), 0),
        ...watching([stroke(1 / 4), stroke(1 / 2), stroke(3 / 4)]),
        ...PLANTED,
      ],
    },
    {
      name: "head-gesture-nod-thoughtful",
      location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 48, column: 7 },
      performers: [PERFORMER],
      composition: STANDING.over({
        id: "gesture",
        location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 51, column: 29 },
        // The lips press through the nods and ease in the pause after them.
        ...AutoMovieMotionHumanChain.modify(Gesture.nod({ ...slowThoughtful, hold: 0.3 }), {
          face: { face: {
            type: "envelope", target: AutoMovieMotionHumanFaceAct.MICRO_MASKS.lipPress,
            onset: "strokeStart", hold: "strokeEnd", offset: "strokeEnd", end: "end",
          } },
        }),
      }),
      promises: [
        ORDER,
        bends("head", "flexion", stroke(1 / 4), slowThoughtful.swing.head),
        { type: "show", channel: "mouthPressLeft", minimum: 0.5, during: { type: "at", instants: [event("strokeEnd")] } },
        ...PLANTED,
      ],
    },
    {
      name: "head-gesture-nod-emphatic",
      location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 70, column: 7 },
      performers: [PERFORMER],
      composition: STANDING.over({
        id: "gesture",
        location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 73, column: 29 },
        ...Gesture.nod(emphatic),
      }),
      promises: [
        ORDER,
        bends("chest", "flexion", stroke(1 / 6), emphatic.swing.chest),
        bends("head", "flexion", stroke(1 / 3), 0),
        bends("head", "flexion", stroke(1 / 2), emphatic.swing.head * emphatic.keep),
        ...PLANTED,
      ],
    },
    ...(["left", "right"] as const).map((side): IMotionFeatureCase => {
      // A positive twist turns left.
      const first: number = side === "left" ? plain.swing.head : -plain.swing.head;
      return {
        name: `head-gesture-shake-${side}`,
        location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 90, column: 9 },
        performers: [PERFORMER],
        composition: STANDING.over({
          id: "gesture",
          location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 93, column: 31 },
          ...AutoMovieMotionHumanChain.modify(Gesture.shakeHead({ ...plain, side }), { gaze: WATCH }),
        }),
        promises: [
          ORDER,
          bends("head", "twist", stroke(1 / 8), first),
          bends("head", "twist", stroke(1 / 4), 0),
          bends("head", "twist", stroke(3 / 8), -first),
          bends("head", "twist", stroke(5 / 8), first * plain.keep),
          bends("head", "twist", stroke(7 / 8), -first * plain.keep),
          // The turn is about the neck's long axis, not toward a shoulder.
          bends("head", "abduction", stroke(1 / 8), 0),
          ...watching([stroke(1 / 8), stroke(3 / 8), stroke(5 / 8)]),
          ...PLANTED,
        ],
      };
    }),
    {
      name: "head-gesture-chin-lift",
      location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 113, column: 7 },
      performers: [PERFORMER],
      composition: STANDING.over({
        id: "gesture",
        location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 116, column: 29 },
        ...AutoMovieMotionHumanChain.modify(Gesture.chinLift({ ...greeting, hold: 0.2 }), {
          face: { face: {
            type: "envelope", target: Gesture.FACES.browFlash,
            onset: "start", hold: "strokeStart", offset: "retract", end: "end",
          } },
        }),
      }),
      promises: [
        ORDER,
        bends("head", "flexion", event("strokeStart"), -greeting.lift.head),
        bends("head", "flexion", event("retract"), -greeting.lift.head),
        bends("head", "flexion", event("end"), 0),
        { type: "show", channel: "browOuterUpLeft", minimum: 0.5, during: {
          type: "between", from: event("strokeStart"), to: event("retract"),
        } },
        { type: "show", channel: "browOuterUpLeft", maximum: 0, during: { type: "at", instants: [event("end")] } },
        ...PLANTED,
      ],
    },
  ];
}

/** An instant of the gesture. */
function event(name: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: name, action: "gesture" };
}

/** A share of the way through the stroke. */
function stroke(share: number): IMotionFeatureCase.IShare {
  return { type: "share", from: event("strokeStart"), to: event("strokeEnd"), share };
}

/** A joint has left the attitude the film opened in by these degrees. */
function bends(
  bone: AutoMovieHumanoidBone,
  axis: IMotionFeaturePromise.IBend["axis"],
  instant: IMotionFeatureCase.Instant,
  degrees: number,
): IMotionFeaturePromise {
  return {
    type: "bend",
    bone,
    axis,
    since: { type: "film", bound: "start" },
    during: { type: "at", instants: [instant] },
    minimum: degrees - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
    maximum: degrees + AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
  };
}

/** Both eyes are on the partner's place at these instants. */
function watching(instants: readonly IMotionFeatureCase.Instant[]): IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
    type: "aim",
    bone,
    at: { type: "world", point: PARTNER },
    during: { type: "at", instants },
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
  }));
}

const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

/** The stand every gesture plays over. */
const STANDING = AutoMovieMotionHumanChain.subject("a").play({
  id: "stand",
  location: { file: "packages/motions/src/executable/cases/feature/headGestureFeatures.ts", line: 183, column: 53 },
  ...AutoMovieMotionHumanEveryday.stand({ hold: 3 }),
});

/** Where a partner's eyes would be, 2 m ahead. */
const PARTNER: IAutoMovieVector3 = { x: 0, y: 1.6, z: 2 };

/** The eyes stay on the partner while the head moves. */
const WATCH: NonNullable<IAutoMovieMotionHumanPlayChange["gaze"]> = {
  target: { type: "world", transform: { position: PARTNER, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  recruit: "eyes",
  start: "start",
  end: "end",
};

const ORDER: IMotionFeaturePromise = {
  type: "order",
  instants: [event("strokeStart"), event("strokeEnd"), event("retract"), event("end")],
};

/** The gesture leaves the stand as it was. */
const PLANTED: readonly IMotionFeaturePromise[] = [
  ...(["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
    type: "contact",
    part,
    kind: "plant",
    open: true,
    during: { type: "between", from: event("strokeStart"), to: event("end") },
  })),
  { type: "end", base: "standing" },
];
