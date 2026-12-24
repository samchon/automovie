import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { handlingPassageFeatures } from "./handlingPassageFeatures";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held prop is lifted clear and set down at a mark and let go: the grip is
 * closed until the prop is placed, the fingers have opened by the release, the
 * prop stays on its mark with the heading it was given, and the hand holds
 * nothing after it.
 */
export function handlingFeatures(): readonly IMotionFeatureCase[] {
  return [...(["right", "left", "turned"] as const).map((variant): IMotionFeatureCase => {
    const hand = variant === "left" ? "left" : "right";
    return {
      name: `handling-put-down-${variant}`,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [carton()],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: here(),
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: here(),
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: hand, hand, lift: LIFT, ...PICK_UP }),
        })
        .play({
          id: "putDown",
          location: here(),
          ...AutoMovieMotionHumanHandling.putDown({
            type: "world", prop: "load", hand, to: MARK, ...PUT_DOWN, ...(variant === "turned" ? { yaw: TURN } : {}),
          }),
        }),
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "gripClosed", action: "pickUp" },
            { type: "event", subject: "a", event: "placed", action: "putDown" },
            { type: "event", subject: "a", event: "release", action: "putDown" },
          ],
        },
        {
          type: "contact",
          part: hand === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "load",
          open: true,
          during: {
            type: "between",
            from: { type: "event", subject: "a", event: "gripClosed", action: "pickUp" },
            to: { type: "event", subject: "a", event: "placed", action: "putDown" },
          },
        },
        {
          type: "contact",
          part: hand === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "load",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        // The carton clears its support by the lift, and rests on its mark while the hand goes away.
        {
          type: "travel", point: { type: "root", subject: "load" },
          from: { type: "event", subject: "a", event: "gripClosed", action: "pickUp" },
          to: { type: "event", subject: "a", event: "lifted", action: "pickUp" },
          measure: "height", minimum: LIFT - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "meet", a: { type: "root", subject: "load" }, b: { type: "world", point: MARK },
          during: {
            type: "between", from: { type: "event", subject: "a", event: "placed", action: "putDown" }, to: { type: "film", bound: "end" },
          },
        },
        ...(variant === "turned" ? [{
          // The handle on the right side has come forward with the turn.
          type: "past", point: { type: "site", prop: "load", site: "right" }, of: { type: "root", subject: "load" },
          along: { x: 0, y: 0, z: 1 },
          minimum: WIDTH / 2 * Math.sin((TURN - AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE) * Math.PI / 180),
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        }] as const : []),
      ],
    };
  }), ...cutShort(), ...handlingPassageFeatures()];
}

/**
 * Another act takes over from a pick-up or a placement. It may before the hand has closed
 * and once the prop is clear of its support, or once a placing hand has opened. In between
 * the prop would be left half held, and the film is refused.
 */
function cutShort(): readonly IMotionFeatureCase[] {
  const pickUp = (cut: boolean, carry?: AutoMovieMotionHumanHandling.IPickUp["carry"]) => ({
    id: "pickUp", location: here(),
    ...AutoMovieMotionHumanHandling.pickUp({
      prop: "load", handle: "right", hand: "right", lift: LIFT, ...PICK_UP,
      ...(carry === undefined ? {} : { carry }),
    }),
    ...(cut ? { interruptedBy: { performer: "a", action: "after" } } : {}),
  });
  const placing = {
    id: "putDown", location: here(),
    ...AutoMovieMotionHumanHandling.putDown({
      type: "world", prop: "load", hand: "right", to: MARK, ...PUT_DOWN,
    }),
    interruptedBy: { performer: "a", action: "after" },
  };
  const after = { id: "after", location: here(), ...AutoMovieMotionHumanEveryday.stand({ hold: 0.6 }) };
  const chain = () => AutoMovieMotionHumanChain.subject("a").play({
    id: "stand", location: here(), ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
  });
  const filmed = (
    name: string, composition: IMotionFeatureCase["composition"], promises: IMotionFeatureCase["promises"],
  ): IMotionFeatureCase => ({
    name, location: here(), performers: [{ subject: "a", body: "m-average" }], props: [carton()],
    composition, promises,
  });
  const cue = (anchor: string, name: string) =>
    ({ type: "instant", performer: "a", anchor, name }) as const;
  const event = (action: string, name: string): IMotionFeatureCase.IEvent => ({ type: "event", subject: "a", action, event: name });
  const end = { type: "film", bound: "end" } as const;
  const load = { type: "root", subject: "load" } as const;
  /** An equal carton out of the way, whose handle says where this one's comes to be. */
  const twin = { ...carton(), id: "twin", frame: at(TWIN) };
  const carried = { x: 0, y: 1, z: 0.4 };
  return [
    {
      ...filmed("handling-pick-up-carried", chain().play(pickUp(false, {
        type: "offset", of: { type: "site", entity: "twin", site: "right" }, axes: "world",
        transform: at({ x: carried.x - TWIN.x, y: carried.y - TWIN.y, z: carried.z - TWIN.z }),
      })).play(after), [
        {
          type: "meet", a: load, b: { type: "world", point: carried },
          during: { type: "at", instants: [event("pickUp", "upright")] },
        },
      ]),
      props: [carton(), twin],
    },
    filmed("handling-pick-up-cut-before-grip",
      chain().play(pickUp(true)).until({ type: "share", ratio: 0.15 }).play(after), [
        {
          type: "travel", point: load, from: { type: "film", bound: "start" }, to: end, measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        { type: "contact", part: "rightHand", kind: "grip", with: "load", open: false, during: { type: "at", instants: [end] } },
      ]),
    // The next act keeps the prop in the hand.
    filmed("handling-pick-up-cut-lifted",
      chain().play(pickUp(true)).until(cue("pickUp", "lifted")).play(after), [
        {
          type: "contact", part: "rightHand", kind: "grip", with: "load", open: true,
          during: { type: "between", from: event("pickUp", "gripClosed"), to: end },
        },
      ]),
    filmed("handling-pick-up-cut-refused",
      chain().play(pickUp(true)).until({ type: "share", ratio: 0.55 }).play(after), [{ type: "refuse", axis: "interruptedBy" }]),
    filmed("handling-put-down-cut-released",
      chain().play(pickUp(false)).play(placing).until(cue("putDown", "release")).play(after), [
        {
          type: "meet", a: load, b: { type: "world", point: MARK },
          during: { type: "between", from: event("putDown", "placed"), to: end },
        },
        { type: "contact", part: "rightHand", kind: "grip", with: "load", open: false, during: { type: "at", instants: [end] } },
      ]),
    filmed("handling-put-down-cut-refused",
      chain().play(pickUp(false)).play(placing).until({ type: "share", ratio: 0.3 }).play(after),
      [{ type: "refuse", axis: "interruptedBy" }]),
  ];
}

/** An empty carton with two side handles, on a table before the person. */
function carton(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: here(),
    subject: AutoMovieArchetypeBox.create({
      location: here(), width: WIDTH, depth: 0.28, height: 0.2, mass: 0.6, sideHandles: true,
    }, 1),
    frame: { position: { x: 0, y: 0.8, z: 0.45 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/** A table-top point at hip height, within a step's reach beside the carton. */
const MARK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.45 };

/** A place on the floor out of reach. */
const TWIN: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };

function at(position: IAutoMovieVector3) {
  return { position, rotation: AutoMovieGeometryQuaternion.identity() };
}

/** Metres of the carton from one side handle to the other. */
const WIDTH = 0.3;

/** Degrees the carton is turned as it is set down. */
const TURN = 30;

/** Metres the carton is lifted clear of the table. */
const LIFT = 0.08;

/** The seconds of each phase of the pick-up. */
const PICK_UP = { reach: 0.4, gripClosed: 0.14, liftOff: 0.25, lifted: 0.3 };

/** The seconds of each phase of the placement, and the metres the hand goes away. */
const PUT_DOWN = { carry: 0.45, releaseSeconds: 0.18, release: 0.35, setback: 0.05, retreat: 0.05 };
