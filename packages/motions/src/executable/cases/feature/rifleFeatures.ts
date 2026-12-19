import { AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRifle } from "../../../templates/firearm/rifle/AutoMovieMotionHumanRifle";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A rifleman takes a percussion rifle in the trigger hand. Shouldered, both
 * hands hold it, the trigger hand by its grip and the other by its fore-end,
 * and it stays in both through the shot, or through a press whose cap fails.
 * In a line volley, each soldier presents and presses on the officer's words
 * of command, and only the soldiers the drawn chance names fail.
 */
export function rifleFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "rifle-make-ready",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle("rifle", 0)],
      composition: held("a", "rifle").play({
        name: "makeReady",
        template: AutoMovieMotionHumanRifle.makeReady,
        params: { rifle: "rifle" },
      }).node,
      promises: [supported("makeReady", "ready")],
    },
    {
      name: "rifle-present",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle("rifle", 0)],
      composition: held("a", "rifle").play({
        name: "presentRifle",
        template: AutoMovieMotionHumanRifle.presentRifle,
        params: { rifle: "rifle" },
      }).node,
      promises: [
        supported("presentRifle", "presented"),
        {
          type: "meet",
          a: { type: "socket", socket: "gripLeft" },
          b: { type: "site", prop: "rifle", site: "foreEnd" },
          during: { type: "at", instants: [at("a", "presentRifle", "presented")] },
        },
      ],
    },
    {
      name: "rifle-fire",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle("rifle", 0)],
      composition: held("a", "rifle")
        .play({
          name: "presentRifle",
          template: AutoMovieMotionHumanRifle.presentRifle,
          params: { rifle: "rifle" },
        })
        .play({
          name: "fireRifle",
          template: AutoMovieMotionHumanRifle.fireRifle,
          params: { rifle: "rifle" },
        }).node,
      promises: [
        {
          type: "order",
          instants: [
            at("a", "presentRifle", "presented"),
            at("a", "fireRifle", "break"),
          ],
        },
        supported("fireRifle", "risen"),
      ],
    },
    {
      name: "rifle-misfire",
      performers: [{ subject: "a", body: "m-average" }],
      props: [rifle("rifle", 0)],
      composition: held("a", "rifle")
        .play({
          name: "presentRifle",
          template: AutoMovieMotionHumanRifle.presentRifle,
          params: { rifle: "rifle" },
        })
        .play({
          name: "misfireRifle",
          template: AutoMovieMotionHumanRifle.misfireRifle,
          params: { rifle: "rifle" },
        }).node,
      promises: [
        {
          type: "order",
          instants: [
            at("a", "presentRifle", "presented"),
            at("a", "misfireRifle", "misfire"),
          ],
        },
        supported("misfireRifle", "misfire"),
      ],
    },
    volley(),
  ];
}

/**
 * Two soldiers abreast present on the word `present` and press on the word
 * `fire`. The volley's chance names soldier `a` alone and fails one cap, so `a`
 * misfires and `b`, whom it does not name, fires.
 */
function volley(): IMotionFeatureCase {
  const track: AutoMovieMotionHumanRifle.IVolleyTracked =
    AutoMovieMotionHumanRifle.prepareVolleyTrack({
      beats: 8,
      orders: [
        { word: "present", time: PRESENT },
        { word: "fire", time: FIRE, caution: 1 },
      ],
      soldiers: ["a"],
      misfireCount: 1,
    });
  const soldier = (subject: string, prop: string): AutoMovieMotionHumanChain =>
    held(subject, prop)
      .play({
        name: "presentRifle",
        template: AutoMovieMotionHumanRifle.presentRifle,
        params: { rifle: prop },
      })
      .sync({ of: "commands", event: "present" })
      .play({
        name: "fireRifle",
        template: AutoMovieMotionHumanRifle.fireRifle,
        params: { rifle: prop, outcome: track.misfires },
      })
      .sync({ of: "commands", event: "fire" });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  return {
    name: "rifle-volley",
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: FILE, y: 0, z: 0 }, yaw: 0 },
    ],
    props: [rifle("rifle", 0), rifle("rifleB", FILE)],
    cues: { drum: track.drum, commands: track.commands },
    composition: soldier("a", "rifle").with(soldier("b", "rifleB")).node,
    promises: [
      {
        type: "order",
        instants: [
          at("a", "presentRifle", "presented"),
          at("a", "fireRifle", "misfire"),
        ],
      },
      {
        type: "order",
        instants: [
          at("b", "presentRifle", "presented"),
          at("b", "fireRifle", "break"),
        ],
      },
      {
        type: "last",
        from: start,
        to: at("a", "presentRifle", "presented"),
        minimum: PRESENT,
      },
      {
        type: "last",
        from: start,
        to: at("a", "fireRifle", "misfire"),
        minimum: FIRE,
      },
      {
        type: "last",
        from: start,
        to: at("b", "fireRifle", "break"),
        minimum: FIRE,
      },
    ],
  };
}

/** The soldier stands and takes the rifle by its grip in the right hand. */
function held(subject: string, prop: string): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject(subject)
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop, handle: "grip", hand: "right", lift: 0 },
    });
}

/** The support hand holds the rifle at an instant of an action. */
function supported(
  action: string,
  event: string,
): IMotionFeatureCase["promises"][number] {
  return {
    type: "contact",
    part: "leftHand",
    kind: "grip",
    with: "rifle",
    open: true,
    during: { type: "at", instants: [at("a", action, event)] },
  };
}

/** An event of a soldier's action. */
function at(
  subject: string,
  action: string,
  event: string,
): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action };
}

/**
 * A percussion rifle lying at the right hand's reach of a soldier who stands
 * `x` metres along the line.
 */
function rifle(subject: string, x: number): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    subject,
    AutoMovieArchetypeStagePercussionRifle.create(),
    { at: { x: x - 0.2, y: 1.0, z: 0.25 }, yaw: 0, fixed: false },
  );
}

/** Metres between the two soldiers' places along the line. */
const FILE = 1;

/** Film second of the word `present`. */
const PRESENT = 4;

/** Film second of the word `fire`. */
const FIRE = 6;
