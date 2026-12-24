import { AutoMovieArchetypeRelayBaton } from "@automovie/archetypes";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";

interface IRelayStage {
  start?: AutoMovieMotionHumanSport.ISprintStart;
}

/**
 * Two sprinting runners pass a baton at the named second: a mimed one, with the
 * incoming fist in the outgoing runner's open palm, and a real one, whose front end goes
 * into that palm inside the takeover zone and which then stays in that hand.
 */
export function relayFeatures(stage: IRelayStage = {}): readonly IMotionFeatureCase[] {
  return [pass("sport-relay-pass", stage, false), pass("sport-relay-pass-baton", stage, true)];
}

/** The first leg of the gallery's relay, in adjacent lanes. */
function pass(name: string, stage: IRelayStage, real: boolean): IMotionFeatureCase {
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
      location: here(),
      ...AutoMovieMotionHumanSport.athletics({ ...start, hold: 1.3 }),
    })
    .play({
      id: "sprint",
      location: here(),
      ...AutoMovieMotionHumanGait.sprint({ to: { x: 8, y: 0, z: 0 } }),
    })
    .over({
      id: "relayPass",
      location: here(),
      ...AutoMovieMotionHumanSport.relayPass({
        role: "incoming",
        hold,
        partner: "b",
        time,
        hand: "right",
        partnerHand: "left",
        approach: 0.45,
        back: 0.45,
        ...(real ? { baton: "baton", end: "front", zone: ZONE } : {}),
      }),
    });
  const outgoing = AutoMovieMotionHumanChain.subject("b")
    .play({
      id: "stand",
      location: here(),
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.5 }),
    })
    .play({
      id: "sprint",
      location: here(),
      ...AutoMovieMotionHumanGait.sprint({ to: { x: 8.04, y: 0, z: 0.42 } }),
    })
    .over({
      id: "relayPass",
      location: here(),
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
    })
    .sync({ type: "instant", performer: "a", anchor: "sprint", calls: [], iterations: [], name: "start" });
  return {
    name,
    location: here(),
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
    ...(real ? {
      props: [{
        ...AutoMovieMotionHumanObject.prop({
          id: "baton", location: here(),
          subject: AutoMovieArchetypeRelayBaton.create({ location: here(), id: "baton", mass: 0.05 }, 1),
          frame: { position: { x: -7, y: 0.9, z: 0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }),
        held: { subject: "a", side: "right" as const, site: "grip" },
      }],
    } : {}),
    composition: [incoming, outgoing],
    promises: [
      {
        type: "order",
        instants: [at("b", "reach"), at("b", "pass"), at("b", "back")],
      },
      {
        type: "meet",
        a: real ? { type: "site", prop: "baton", site: "front" } : { type: "socket", subject: "a", socket: "fistRight" },
        b: { type: "socket", subject: "b", socket: "palmLeft" },
        during: { type: "at", instants: [at("b", "pass")] },
      },
      ...(real ? [
        holds("a", "rightHand", true, { type: "film", bound: "start" }),
        holds("b", "leftHand", true, at("b", "back")),
        holds("a", "rightHand", false, at("b", "back")),
        // The thirty metres of the zone lie along the lanes.
        ...([{ point: ZONE.from, minimum: 0 }, { point: ZONE.to, maximum: 0 }]).map(({ point, ...bound }): IMotionFeaturePromise => ({
          type: "past", point: { type: "site", prop: "baton", site: "grip" }, of: { type: "world", point },
          along: { x: 1, y: 0, z: 0 }, ...bound, during: { type: "at", instants: [at("b", "pass")] },
        })),
      ] : []),
    ],
  };
}

/** One of the runners has the baton in the hand at an instant, or has not. */
function holds(subject: string, part: "leftHand" | "rightHand", open: boolean, instant: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return { type: "contact", subject, part, kind: "grip", with: "baton", open, during: { type: "at", instants: [instant] } };
}

/** A takeover zone of thirty metres about the place of the exchange. */
const ZONE = { from: { x: -12, y: 0, z: 0.2 }, to: { x: 18, y: 0, z: 0.2 } } as const;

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
