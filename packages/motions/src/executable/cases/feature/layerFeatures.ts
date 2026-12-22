import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieMotionHumanSecondary } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { ACTING_LINE } from "./actingCase";

const FILE = "packages/motions/src/executable/cases/feature/layerFeatures.ts";

/**
 * What lives over a person's actions moves their body and leaves their feet and
 * their grip where the actions put them.
 */
export function layerFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      ...standing("layer-breath-after-effort"),
      performers: [{ subject: "a", body: "m-average", layers: [
        AutoMovieMotionHumanSecondary.breath({ rate: 15, exertion: [{ start: 0, end: 4, level: 1, recovery: 4 }] }),
      ] }],
      promises: [...PLANTED, moves("chest", 0.25, 0.4)],
    },
    {
      ...standing("layer-idle-waiting"),
      performers: [{ subject: "a", body: "m-average", layers: [{
        type: "idle",
        sway: { rate: 6, forward: 0.02, sideways: 0.015 },
        headDrift: { rate: 12, amplitude: 6 },
        fingers: { rate: 40, amplitude: 12 },
        allowGazeDrift: 10,
      }] }],
      promises: [...PLANTED, moves("hips", 0, 0.5), moves("head", 0, 0.5)],
    },
    {
      ...standing("layer-mood-dejected"),
      performers: [{ subject: "a", body: "m-average", style: { mood: DEJECTED } }],
      promises: [...PLANTED,
        { type: "bend", bone: "chest", axis: "flexion", minimum: 10, during: WHOLE },
        { type: "bend", bone: "neck", axis: "flexion", minimum: 5, during: WHOLE },
      ],
    },
    {
      ...standing("layer-mood-tiring"),
      performers: [{ subject: "a", body: "m-average", layers: [
        { type: "posturalMood", mood: { ...DEJECTED, blend: 4 } },
      ] }],
      promises: [...PLANTED,
        { type: "bend", bone: "chest", axis: "flexion", since: { type: "film", bound: "start" }, minimum: 10,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] } },
      ],
    },
    {
      ...standing("layer-eyes-looking-about"),
      performers: [{ subject: "a", body: "m-average", layers: [{ type: "eyes", blinkRate: 15, fixationScan: "environment" }] }],
      promises: [
        ...PLANTED,
        // A look around a place stays within a few degrees of it, and the head keeps still.
        { type: "bend", bone: "leftEye", axis: "twist", minimum: -4, maximum: 4, during: WHOLE },
        { type: "bend", bone: "head", axis: "twist", since: { type: "film", bound: "start" }, minimum: -0.1, maximum: 0.1, during: WHOLE },
      ],
    },
    {
      name: "layer-laugh-holding",
      location: { file: FILE, line: 65, column: 7 },
      performers: [{ subject: "a", body: "m-average", layers: [AutoMovieMotionHumanSecondary.affect([{
        name: "laugh", time: { of: "hold" }, duration: 1.2, amplitude: 1,
        pulses: [{
          angles: [
            { bone: "chest", x: 8 }, { bone: "leftShoulder", y: 5 }, { bone: "rightShoulder", y: 5 },
          ],
          pattern: { type: "keys", keys: [{ value: 0 }, { share: 0.5, value: 1 }, { share: 1, value: 0 }] },
        }],
      }])] }],
      props: [AutoMovieMotionHumanObject.prop({
        id: "load",
        location: { file: FILE, line: 79, column: 15 },
        subject: AutoMovieArchetypeBox.create({
          width: 0.3, depth: 0.28, height: 0.2, mass: 0.6, sideHandles: true,
          location: { file: FILE, line: 82, column: 18 },
        }, 1),
        frame: { position: { x: 0, y: 0.8, z: 0.45 }, rotation: AutoMovieGeometryQuaternion.identity() },
      })],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "pickUp",
          location: { file: FILE, line: 88, column: 9 },
          ...AutoMovieMotionHumanHandling.pickUp({
            prop: "load", handle: "right", hand: "right", lift: 0.08, reach: 0.4, gripClosed: 0.14, liftOff: 0.25, lifted: 0.3,
          }),
        })
        .play({
          id: "hold",
          location: { file: FILE, line: 95, column: 9 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 1.2 }),
        }),
      promises: [
        {
          type: "contact", part: "rightHand", kind: "grip", with: "load", open: true,
          during: { type: "between", from: held("start"), to: held("end") },
        },
        { type: "bend", bone: "chest", axis: "flexion", since: held("start"), minimum: 3,
          during: { type: "at", instants: [{ type: "share", from: held("start"), to: held("end"), share: 0.5 }] } },
      ],
    },
    {
      ...standing("layer-weight-shift"),
      performers: [{ subject: "a", body: "m-average", layers: [{ type: "idle", weightShift: { rate: 12, amplitude: 0.3 } }] }],
      promises: [...PLANTED, moves("hips", 0, 1)],
    },
    {
      ...standing("layer-speech-cadence"),
      performers: [{ subject: "a", body: "m-average", layers: [
        { type: "speechCadence", headScale: 5, browScale: 0.3, breathCoupling: true },
      ] }],
      // The accent of the line falls on the middle of the film.
      speech: [{ ...ACTING_LINE, performer: "a", start: 4 - ACTING_LINE.words[0]!.stress!.frame / ACTING_LINE.fps }],
      promises: [
        ...PLANTED,
        { type: "bend", bone: "head", axis: "flexion", since: { type: "film", bound: "start" }, minimum: 1.5, during: MIDDLE },
        { type: "show", channel: "browInnerUp", minimum: 0.2, during: MIDDLE },
      ],
    },
  ];
}

/** Halfway through the film. */
const MIDDLE: IMotionFeatureCase.IAt = {
  type: "at",
  instants: [{ type: "share", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" }, share: 0.5 }],
};

/** Synthetic authored carriage of a dejected person, degrees. */
const DEJECTED = { thorax: 14, shoulderProtraction: 8, neck: 10, head: 6 } as const;

/** From the first second of the film to the last. */
const WHOLE: IMotionFeatureCase.IBetween = {
  type: "between",
  from: { type: "film", bound: "start" },
  to: { type: "film", bound: "end" },
};

/** Both feet stay planted under whatever the layers do. */
const PLANTED: readonly IMotionFeaturePromise[] = (["leftFoot", "rightFoot"] as const).map((part) =>
  ({ type: "contact", part, kind: "plant", open: true, during: WHOLE }));

/** One performer who only stands. */
function standing(name: string): { name: string } & Pick<IMotionFeatureCase, "location" | "composition"> {
  const composition: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a").play({
    id: "stand",
    location: { file: FILE, line: 157, column: 5 },
    ...AutoMovieMotionHumanEveryday.stand({ hold: 8 }),
  });
  return { name, location: { file: FILE, line: 160, column: 3 }, composition };
}

/** A joint of the trunk is not where it was, by more than a still body drifts. */
function moves(bone: AutoMovieHumanoidBone, from: number, to: number): IMotionFeaturePromise {
  function at(share: number): IMotionFeatureCase.IShare {
    return { type: "share", from: WHOLE.from, to: WHOLE.to, share };
  }
  return { type: "travel", point: { type: "joint", bone }, from: at(from), to: at(to), minimum: 0.001 };
}

function held(event: "start" | "end"): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action: "hold", event };
}
