import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A partner passes a ball from the chest and the receiver catches it out of its
 * flight, with one hand or both palms: the release comes before the contact and
 * the contact before the ball is secured, the passer has let go and the
 * receiver's hands keep the ball.
 */
export function catchFeatures(): readonly IMotionFeatureCase[] {
  return [
    caught("catch-one-hand", { hand: "right" }, ["right"]),
    caught("catch-two-palms", { hands: ["left", "right"] }, ["left", "right"]),
  ];
}

/** One pass from a partner standing opposite and its reception. */
function caught(
  name: string,
  selection:
    | { hand: AutoMovieHumanSide }
    | { hands: readonly ["left", "right"] },
  hands: readonly AutoMovieHumanSide[],
): IMotionFeatureCase {
  const received = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "b",
    event,
    action: "stageCatch",
  });
  return {
    name,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 2.5 }, yaw: 180 },
    ],
    props: [THROW_CASE_BALL],
    solids: { ball: [THROW_CASE_SPHERE] },
    composition: [
      AutoMovieMotionHumanChain.subject("a").play({
        id: "chestPass",
        location: here(),
        ...AutoMovieMotionHumanCourt.chestPass({ prop: THROW_CASE_BALL.id, at: TARGET, flightDuration: FLIGHT }),
      }),
      AutoMovieMotionHumanChain.subject("b").play({
        id: "stageCatch",
        location: here(),
        ...AutoMovieMotionHumanCourt.stageCatch({
          partner: { performer: "a", action: "chestPass" },
          ball: THROW_CASE_BALL.id, intercept: FLIGHT, give: GIVE, ...selection,
        }),
      }),
    ],
    promises: [
      {
        type: "order",
        instants: [
          { type: "event", subject: "a", event: "release", action: "chestPass" },
          received("contact"),
          received("secured"),
          received("held"),
        ],
      },
      {
        type: "custody",
        subject: "b",
        prop: THROW_CASE_BALL.id,
        during: { type: "at", instants: [received("held")] },
      },
      {
        type: "contact",
        part: "rightHand",
        with: THROW_CASE_BALL.id,
        open: false,
        during: { type: "at", instants: [received("secured"), received("held")] },
      },
      ...hands.map(
        (side) =>
          ({
            type: "contact",
            subject: "b",
            part: `${side}Hand`,
            with: THROW_CASE_BALL.id,
            open: true,
            during: { type: "at", instants: [received("secured"), received("held")] },
          }) as const,
      ),
    ],
  };
}

/** Where the pass is aimed: chest height, a hand's reach ahead of the receiver. */
const TARGET: IAutoMovieVector3 = { x: 0, y: 1.2, z: 2.2 };

/** The pass's flight, seconds, which is also when the receiver meets it. */
const FLIGHT = 0.42;

/** Seconds the receiver spends on taking the ball's speed. */
const GIVE = 0.55;
