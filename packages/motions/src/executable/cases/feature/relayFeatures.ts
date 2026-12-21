import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IRelayStage {
  start?: AutoMovieMotionHumanSport.ISprintStart;
}

/**
 * Two sprinting runners pass a mimed baton: at the named second the incoming
 * fist is in the outgoing runner's open palm.
 */
export function relayFeatures(stage: IRelayStage = {}): readonly IMotionFeatureCase[] {
  return [mimedPass(stage)];
}

/** The first leg of the gallery's relay, in adjacent lanes. */
function mimedPass(stage: IRelayStage): IMotionFeatureCase {
  const start = stage.start ?? DEFAULT_START;
  const at = (subject: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action: "relayPass",
  });
  const time: number = 3.9;
  const hold: number = 0.2;
  // Both runners sprint through the exchange and the return to arm swing.
  // The former ten-metre lanes ended before the 4.55 s overlay exit.
  const incoming = AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "athletics",
      location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 27, column: 7 },
      ...AutoMovieMotionHumanSport.athletics({ ...start, hold: 1.3 }),
    })
    .play({
      id: "sprint",
      location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 32, column: 7 },
      ...AutoMovieMotionHumanGait.sprint({ to: { x: 8, y: 0, z: 0 } }),
    })
    .over((overlay) =>
      overlay.play({
        id: "relayPass",
        location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 38, column: 9 },
        ...AutoMovieMotionHumanSport.relayPass({
          role: "incoming",
          hold,
          partner: "b",
          time,
          hand: "right",
          partnerHand: "left",
          approach: 0.45,
          back: 0.45,
        }),
      }),
    );
  const outgoing = AutoMovieMotionHumanChain.subject("b")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 51, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.5 }),
    })
    .play({
      id: "sprint",
      location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 56, column: 7 },
      ...AutoMovieMotionHumanGait.sprint({ to: { x: 8.04, y: 0, z: 0.42 } }),
    })
    .over((overlay) =>
      overlay.play({
        id: "relayPass",
        location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 62, column: 9 },
        ...AutoMovieMotionHumanSport.relayPass({
          role: "outgoing",
          hold,
          partner: "a",
          time,
          hand: "left",
          palm: { x: 0.2, y: 0.1, z: -0.3 },
          approach: 0.45,
          back: 0.45,
        }),
      }),
    )
    .sync({ type: "instant", performer: "a", anchor: "sprint", calls: [], iterations: [], name: "start" });
  return {
    name: "sport-relay-pass",
    location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 75, column: 5 },
    performers: [
      {
        subject: "a",
        body: "m-average",
        at: { x: -7, y: 0, z: 0 },
        yaw: 90,
      },
      {
        subject: "b",
        body: "f-average",
        at: { x: -6.96, y: 0, z: 0.42 },
        yaw: 90,
      },
    ],
    composition: [incoming, outgoing],
    promises: [
      {
        type: "order",
        instants: [at("b", "reach"), at("b", "pass"), at("b", "back")],
      },
      {
        type: "meet",
        a: { type: "socket", subject: "a", socket: "fistRight" },
        b: { type: "socket", subject: "b", socket: "palmLeft" },
        during: { type: "at", instants: [at("b", "pass")] },
      },
    ],
  };
}

const DEFAULT_START: AutoMovieMotionHumanSport.ISprintStart = {
  front: "left",
  line: {
    type: "world",
    transform: { position: { x: -6.2, y: 0, z: 0 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
  },
  frontStep: 0.4,
  rearStep: 0.4,
  raise: 0.5,
  hold: 1.3,
  marks: { pitch: 65, joints: { leftUpperLeg: { flexion: 100 }, leftLowerLeg: { flexion: 110 }, rightUpperLeg: { flexion: 80 }, rightLowerLeg: { flexion: 110 } } },
  set: { pitch: 75, joints: { leftUpperLeg: { flexion: 85 }, leftLowerLeg: { flexion: 90 }, rightUpperLeg: { flexion: 65 }, rightLowerLeg: { flexion: 60 } } },
  landmarks: {
    frontHip: [{ bone: "leftUpperLeg" }],
    frontKnee: [{ bone: "leftLowerLeg" }],
    frontAnkle: [{ bone: "leftFoot" }],
    frontShoulder: [{ bone: "leftUpperArm" }],
    rearHip: [{ bone: "rightUpperLeg" }],
    rearKnee: [{ bone: "rightLowerLeg" }],
    rearAnkle: [{ bone: "rightFoot" }],
  },
};
