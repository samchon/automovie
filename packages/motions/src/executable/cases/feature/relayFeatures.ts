import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { need } from "./need";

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
  const start = need(stage.start, "sport-relay-pass needs authored sprint start stance, postures and landmarks.");
  const at = (subject: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action: "relayPass",
  });
  const time: number = 3.9;
  const incoming = AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "athletics",
      location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 27, column: 7 },
      ...AutoMovieMotionHumanSport.athletics(
        start.on !== undefined
          ? { ...start, hold: 1.3 }
          : { ...start, hold: 1.3 },
      ),
    })
    .play({
      id: "sprint",
      location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 32, column: 7 },
      ...AutoMovieMotionHumanGait.sprint({ to: { x: 3, y: 0, z: 0 } }),
    })
    .over((overlay) =>
      overlay.play({
        id: "relayPass",
        location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 38, column: 9 },
        ...AutoMovieMotionHumanSport.relayPass({
          role: "incoming",
          partner: "b",
          time,
          hand: "right",
          partnerHand: "left",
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
      ...AutoMovieMotionHumanGait.sprint({ to: { x: 3.04, y: 0, z: 0.42 } }),
    })
    .over((overlay) =>
      overlay.play({
        id: "relayPass",
        location: { file: "packages/motions/src/executable/cases/feature/relayFeatures.ts", line: 62, column: 9 },
        ...AutoMovieMotionHumanSport.relayPass({
          role: "outgoing",
          partner: "a",
          time,
          hand: "left",
          palm: { x: 0.2, y: 0.1, z: -0.3 },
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
