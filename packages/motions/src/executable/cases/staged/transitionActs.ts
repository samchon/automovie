import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import {
  AutoMovieMotionAquatic,
  AutoMovieMotionFrame,
  AutoMovieMotionKneel,
  AutoMovieMotionPassage,
  AutoMovieMotionTravel,
} from "../../../index";

interface ITransitions {
  readonly accelerate: IAutoMovieStagingGroup;
  readonly rise: IAutoMovieStagingGroup;
  readonly swim: readonly IAutoMovieStagingGroup[];
}

/** Independent ways out of a walk, a low hold and a stationary scull. */
export function transitionActs(body: string, from: IAutoMovieInstantReference): ITransitions {
  const { on, beside, moment, turned } = AutoMovieMotionFrame;
  const level = on("ground", "top");
  const step = (name: string, arrives: number, z: number | null, foot?: string): AutoMovieMotionPassage.ICourse.IBeat => ({
    name, arrives, sets: null, turns: null, joints: [], free: [],
    root: z === null ? null : { frame: on(body), in: level, place: { z }, spread: { distance: 0.001, angle: 0.5 } },
    named: foot === undefined ? [] : [
      { frame: on(body, foot), in: level, place: { y: 0.06 }, spread: { distance: 0.001, angle: 0.5 } },
    ],
  });
  const stand = (foot: string, x: number, z: number, start: string, to: string | null): AutoMovieMotionPassage.ICourse.IContact => ({
    a: beside(level, { x, z }), b: on(body, foot), from: start, to, sets: null,
  });
  // Both knees return to this bend as the tread fades and the swimmer pitches forward.
  const flutter: AutoMovieMotionAquatic.ICurve = { mean: 15, sines: [{ amplitude: 10, phase: 0 }] };
  const straighten = (of: string): AutoMovieMotionTravel.IKeys => ({
    joint: { of }, pace: { type: "eased" }, values: [[0, AutoMovieMotionAquatic.SCULL.elbowFlexion.mean], [0.75, 0]],
  });
  const stroke = (share: number, left: number, right: number, leftKnee: number, rightKnee: number) => ({
    share,
    values: [
      { of: "leftUpperArm", axis: "x", value: left },
      { of: "rightUpperArm", axis: "x", value: right },
      { of: "leftLowerLeg", value: leftKnee },
      { of: "rightLowerLeg", value: rightKnee },
    ] as const,
  });
  return {
    // Both feet bear after the first landing. The next stride has a flight instead.
    accelerate: AutoMovieMotionPassage.course({
      id: "stride", from, balanced: [],
      beats: [
        step("load", 0.08, 0.032),
        step("pass", 0.12, 0.08, "foot0"),
        step("land", 0.2, 0.16),
        step("release", 0.1, 0.21),
        step("push", 0.25, null, "foot1"),
        step("catch", 0.15, null, "foot0"),
        step("over", 0.2, 0.58),
      ],
      contacts: [
        stand("foot0", 0.1, 0, "begin", "load"),
        stand("foot1", -0.1, 0, "begin", "release"),
        stand("foot0", 0.1, 0.3, "land", "push"),
        stand("foot1", -0.1, 0.58, "catch", null),
      ],
    }),
    rise: AutoMovieMotionKneel.crouch({
      id: "dip", body, from, ground: level, low: "half", braced: false, still: 0.3,
      seconds: { lowers: 0.6, holds: 0.4, rises: 0.7 },
    }),
    swim: [
      AutoMovieMotionAquatic.treadWater({
        id: "tread", body, from, cycles: 2, period: 0.75, ramp: 0.375,
        stays: { frame: on(body), in: { type: "world" }, place: { x: 0, y: 0, z: 0 }, spread: { distance: 0.001, angle: 0.5 } },
        limbs: [
          { id: "leftKick", phase: 0, joints: [{ of: "leftLowerLeg", sign: 1, curve: flutter }] },
          { id: "rightKick", phase: 0.5, joints: [{ of: "rightLowerLeg", sign: 1, curve: flutter }] },
          { id: "left", phase: 0, joints: [{ of: "leftLowerArm", sign: 1, curve: AutoMovieMotionAquatic.SCULL.elbowFlexion }] },
          { id: "right", phase: 0, joints: [{ of: "rightLowerArm", sign: 1, curve: AutoMovieMotionAquatic.SCULL.elbowFlexion }] },
        ],
      }),
      AutoMovieMotionTravel.go({
        id: "afloat", body, frame: on(body), from, lasts: moment("tread/end"),
        faces: "keyed", marks: [{ at: 0 }],
      }),
      AutoMovieMotionTravel.go({
        id: "tip", body, frame: on(body), from: moment("tread/end"), lasts: null,
        faces: "keyed",
        marks: [
          { at: 0, velocity: { x: 0, y: 0, z: 0 } },
          { at: 0.75, y: 0.45, z: 0.25, pitch: -80, velocity: { x: 0, y: 0, z: 0 } },
        ],
        keys: [straighten("leftLowerArm"), straighten("rightLowerArm")],
      }),
      AutoMovieMotionAquatic.swim({
        id: "swim", from: moment("tip/end"),
        carrier: {
          pace: { type: "even", ramp: 0.3 },
          course: {
            type: "points", frame: on(body), in: { type: "world" },
            points: [{ place: { x: 0, y: 0.45, z: 0.25 } }, { place: { x: 0, y: 0.45, z: 2.25 } }],
            attitude: { type: "keyed", keys: [
              { at: moment("swim/begin"), rotation: turned("x", 80) },
            ] },
          },
        },
        strokes: {
          period: { least: 1.5, most: 1.5 }, count: 2,
          parts: [{
            id: "pull", phase: 0, overlap: 0, positions: [], contacts: [],
            joints: [{
              body, pace: { type: "keyed" },
              keys: [
                stroke(0, 0, 0, flutter.mean, flutter.mean),
                stroke(0.25, 120, -20, 35, 5),
                stroke(0.5, 0, 0, flutter.mean, flutter.mean),
                stroke(0.75, -20, 120, 5, 35),
                stroke(1, 0, 0, flutter.mean, flutter.mean),
              ],
            }],
          }],
        },
      }),
    ],
  };
}
