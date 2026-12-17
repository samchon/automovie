import { AutoMovieArchetypeBook } from "@automovie/archetypes";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A hand pinches the edge of a book's page, turns the leaf, and goes back
 * empty: the pinch closes on the page edge before the page is turned, and the
 * grip is open only between the two.
 */
export function fingerFeatures(): readonly IMotionFeatureCase[] {
  const event = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "turnPage",
  });
  return (["right", "left"] as const).map(
    (side): IMotionFeatureCase => ({
      name: `finger-turn-page-${side}`,
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        AutoMovieMotionHumanObject.prop(
          "book",
          requireArchetypeFixture(AutoMovieArchetypeBook.create()),
          { at: { x: 0, y: 0.8, z: 0.4 }, yaw: 0 },
        ),
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({
          name: "turnPage",
          template: AutoMovieMotionHumanFingerActs.turnPage,
          params: {
            book: "book",
            side,
            angle: 150,
            approach: 0.6,
            turn: 0.8,
            recover: 0.5,
          },
        }).node,
      promises: [
        { type: "order", instants: [event("pageHeld"), event("pageTurned")] },
        {
          type: "meet",
          a: { type: "site", prop: "book", site: "page-edge" },
          b: {
            type: "socket",
            subject: "a",
            socket: side === "right" ? "gripRight" : "gripLeft",
          },
          during: { type: "at", instants: [event("pageHeld")] },
        },
        {
          type: "contact",
          part: side === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "book",
          open: true,
          during: { type: "between", from: event("pageHeld"), to: event("pageTurned") },
        },
        {
          type: "contact",
          part: side === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "book",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    }),
  );
}
