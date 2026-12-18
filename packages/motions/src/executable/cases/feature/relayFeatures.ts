import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * Two sprinting runners pass a mimed baton: at the named second the incoming
 * fist is in the outgoing runner's open palm.
 */
export function relayFeatures(): readonly IMotionFeatureCase[] {
  return [mimedPass()];
}

/** The first leg of the gallery's relay, in adjacent lanes. */
function mimedPass(): IMotionFeatureCase {
  const at = (subject: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action: "relayPass",
  });
  const time: number = 3.9;
  const incoming = AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "athletics",
      template: AutoMovieMotionHumanSport.athletics,
      params: { hold: 1.3 },
    })
    .play({
      name: "sprint",
      anchor: "leg",
      template: AutoMovieMotionHumanGait.sprint,
      params: { to: { x: 3, y: 0, z: 0 } },
    })
    .over((overlay) =>
      overlay.play({
        name: "relayPass",
        template: AutoMovieMotionHumanSport.relayPass,
        params: {
          role: "incoming",
          partner: "b",
          time,
          hand: "right",
          partnerHand: "left",
        },
      }),
    );
  const outgoing = AutoMovieMotionHumanChain.subject("b")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.5 },
    })
    .play({
      name: "sprint",
      template: AutoMovieMotionHumanGait.sprint,
      params: { to: { x: 3.04, y: 0, z: 0.42 } },
    })
    .over((overlay) =>
      overlay.play({
        name: "relayPass",
        template: AutoMovieMotionHumanSport.relayPass,
        params: {
          role: "outgoing",
          partner: "a",
          time,
          hand: "left",
          palm: { x: 0.2, y: 0.1, z: -0.3 },
        },
      }),
    )
    .sync({ of: "leg", event: "start" });
  return {
    name: "sport-relay-pass",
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
    composition: { type: "parallel", parts: [incoming.node, outgoing.node] },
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
