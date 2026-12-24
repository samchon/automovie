import { AutoMovieArchetypeStageBallProp, AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRifle } from "../../../templates/firearm/rifle/AutoMovieMotionHumanRifle";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import { fliesOff } from "../internal/fliesOff";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { siteAt, UP } from "./workCase";

/**
 * A rifleman takes a percussion rifle in the trigger hand. Shouldered, both
 * hands hold it, the trigger hand by its grip and the other by its fore-end,
 * its butt is in the shoulder of the trigger hand and its bore looks at the
 * mark. The finger draws the trigger while the bore keeps to the mark; then the
 * shot throws the muzzle up, or the shooter of a failed cap sinks it, and the
 * bore comes back. In a line volley, each soldier presents and presses on the
 * officer's words of command, and only the soldiers the drawn chance names fail.
 */
export function rifleFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "rifle-make-ready",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [rifle("rifle", 0)]; },
      get composition() {
        return held("a", "rifle").play({
          id: "makeReady",
          location: here(),
          ...AutoMovieMotionHumanRifle.makeReady({
            ...MAKE_READY,
            rifle: "rifle",
          }),
        });
      },
      promises: [
        ...supported("makeReady", "ready"),
        // The butt has come below the shoulder and the muzzle is up.
        {
          type: "past", point: siteAt("rifle", "butt"), of: { type: "joint", bone: "rightUpperArm" }, along: UP,
          maximum: -1.15, per: HAND_BREADTHS,
          during: { type: "between", from: at("a", "makeReady", "ready"), to: { type: "film", bound: "end" } },
        },
        bore("rifle", SHOULDERS.ready.rise, { type: "between", from: at("a", "makeReady", "ready"), to: { type: "film", bound: "end" } }),
      ],
    },
    {
      name: "rifle-present",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [rifle("rifle", 0)]; },
      get composition() {
        return held("a", "rifle").play({
          id: "presentRifle",
          location: here(),
          ...AutoMovieMotionHumanRifle.presentRifle({
            ...PRESENTING,
            rifle: "rifle",
          }),
        });
      },
      promises: presented("right"),
    },
    {
      // The same with the end of the stock shown, which presses on the shoulder and does not go into it.
      name: "rifle-present-butt",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [rifle("rifle", 0)];
      },
      solids: { rifle: [BUTT] },
      get composition() {
        return held("a", "rifle").play({
          id: "presentRifle",
          location: here(),
          ...AutoMovieMotionHumanRifle.presentRifle({ ...PRESENTING, rifle: "rifle" }),
        });
      },
      promises: [
        ...presented("right"),
        {
          type: "clears", bones: ["chest", "rightShoulder", "rightUpperArm"], prop: "rifle",
          during: { type: "between", from: at("a", "presentRifle", "presented"), to: { type: "film", bound: "end" } },
        },
      ],
    },
    {
      // The same from the left shoulder: the grip goes to the left hand and the right shoulder ahead.
      name: "rifle-present-left",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [rifle("rifle", 0.4)]; },
      get composition() {
        return held("a", "rifle", "left").play({
          id: "presentRifle",
          location: here(),
          ...AutoMovieMotionHumanRifle.presentRifle({
            ...PRESENTING,
            rifle: "rifle", hand: "left", goal: shouldered("left", "aim"),
          }),
        });
      },
      promises: presented("left"),
    },
    {
      name: "rifle-fire",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [rifle("rifle", 0)]; },
      get composition() {
        return held("a", "rifle")
          .play({
            id: "presentRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.presentRifle({
              ...PRESENTING,
              rifle: "rifle",
            }),
          })
          .play({
            id: "fireRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.fireRifle({
              ...FIRING,
              rifle: "rifle",
            }),
          });
      },
      promises: [
        {
          type: "order",
          instants: [
            at("a", "presentRifle", "presented"),
            at("a", "fireRifle", "break"),
          ],
        },
        ...supported("fireRifle", "risen"),
        ...shot("a", "rifle"),
      ],
    },
    {
      // The same shot with a ball, which leaves the muzzle and flies toward the mark.
      name: "rifle-fire-round",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [rifle("rifle", 0), ball()]; },
      get composition() {
        return held("a", "rifle")
          .play({
            id: "presentRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.presentRifle({ ...PRESENTING, rifle: "rifle" }),
          })
          .play({
            id: "fireRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.fireRifle({
              ...FIRING, rifle: "rifle", shot: { prop: "ball", speed: BALL_SPEED, lock: 0.02 },
            }),
          });
      },
      promises: [
        ...shot("a", "rifle"),
        {
          type: "order",
          instants: [at("a", "fireRifle", "break"), at("a", "fireRifle", "launch"), at("a", "fireRifle", "risen")],
        },
        fliesOff("ball", at("a", "fireRifle", "launch"), AHEAD, BALL_SPEED, 0.04),
      ],
    },
    {
      name: "rifle-misfire",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [rifle("rifle", 0)]; },
      get composition() {
        return held("a", "rifle")
          .play({
            id: "presentRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.presentRifle({
              ...PRESENTING,
              rifle: "rifle",
            }),
          })
          .play({
            id: "misfireRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.misfireRifle({
              ...MISFIRING,
              rifle: "rifle",
            }),
          });
      },
      promises: [
        {
          type: "order",
          instants: [
            at("a", "presentRifle", "presented"),
            at("a", "misfireRifle", "misfire"),
          ],
        },
        ...supported("misfireRifle", "misfire"),
        ...pressed("a", "rifle", "misfireRifle", "misfire"),
        // The muzzle has sunk with the flinch and is back on the mark at the end.
        bore("rifle", SHOULDERS.flinch.rise, { type: "at", instants: [at("a", "misfireRifle", "misfire")] }),
        bore("rifle", 0, { type: "at", instants: [{ type: "film", bound: "end" }] }),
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
      bpm: 120,
      beats: 8,
      orders: [
        { word: "present", time: PRESENT },
        { word: "fire", time: FIRE, caution: 1 },
      ],
      soldiers: ["a"],
      misfireCount: 1,
    });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  return {
    name: "rifle-volley",
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: FILE, y: 0, z: 0 }, yaw: 0 },
    ],
    get props() { return [rifle("rifle", 0), rifle("rifleB", FILE)]; },
    cues: { drum: track.drum, commands: track.commands },
    get composition() {
      const soldier = (subject: string, prop: string): AutoMovieMotionHumanChainCore =>
        held(subject, prop)
          .play({
            id: "presentRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.presentRifle({ ...PRESENTING, rifle: prop }),
          })
          .sync({ type: "cue", track: "commands", event: "present", index: 0 })
          .play({
            id: "fireRifle",
            location: here(),
            ...AutoMovieMotionHumanRifle.fireRifle({ ...FIRING, rifle: prop, outcome: track.misfires, misfire: MISFIRING.misfire }),
          })
          .sync({ type: "cue", track: "commands", event: "fire", index: 0 });
      return [soldier("a", "rifle"), soldier("b", "rifleB")];
    },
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
      // The muzzle of the failed cap sinks and the one that fired is thrown up.
      bore("rifle", SHOULDERS.flinch.rise, { type: "at", instants: [at("a", "fireRifle", "misfire")] }),
      bore("rifleB", SHOULDERS.recoil.rise, { type: "at", instants: [at("b", "fireRifle", "risen")] }),
    ],
  };
}

/** The soldier stands and takes the rifle by its grip in the trigger hand. */
function held(subject: string, prop: string, hand: AutoMovieHumanSide = "right"): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject)
    .play({
      id: "stand",
      location: here(),
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: here(),
      ...AutoMovieMotionHumanHandling.pickUp({ prop, handle: "grip", hand, lift: 0, reach: 0.35, gripClosed: 0 }),
    });
}

/** Both hands hold the rifle at an instant of an action. */
function supported(action: string, event: string): readonly IMotionFeaturePromise[] {
  return (["leftHand", "rightHand"] as const).map((part) => ({
    type: "contact", part, kind: "grip", with: "rifle", open: true,
    during: { type: "at", instants: [at("a", action, event)] },
  }));
}

/** The rifle is in the shoulder of the trigger hand, on the mark, from `presented` to the end. */
function presented(hand: AutoMovieHumanSide): readonly IMotionFeaturePromise[] {
  const during = {
    type: "between", from: at("a", "presentRifle", "presented"), to: { type: "film", bound: "end" },
  } as const;
  return [
    ...supported("presentRifle", "presented"),
    {
      type: "meet",
      a: { type: "socket", socket: hand === "right" ? "gripLeft" : "gripRight" },
      b: siteAt("rifle", "foreEnd"),
      during: { type: "at", instants: [at("a", "presentRifle", "presented")] },
    },
    {
      type: "apart", a: siteAt("rifle", "butt"),
      b: { type: "joint", bone: hand === "right" ? "rightUpperArm" : "leftUpperArm" },
      maximum: 1.1, per: HAND_BREADTHS, during,
    },
    bore("rifle", 0, during),
    // The shoulder of the supporting hand is ahead of the one that takes the butt.
    {
      type: "past", point: { type: "joint", bone: hand === "right" ? "leftUpperArm" : "rightUpperArm" },
      of: { type: "joint", bone: hand === "right" ? "rightUpperArm" : "leftUpperArm" }, along: AHEAD,
      minimum: 0.6, per: HAND_BREADTHS, during,
    },
  ];
}

/** The finger lies on the trigger and draws it back in a rifle that keeps to the mark. */
function pressed(subject: string, prop: string, action: string, event: string): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "travel", point: siteAt(prop, "trigger"), from: at(subject, action, "start"), to: at(subject, action, event),
      along: AHEAD, maximum: -TRIGGER + SITE,
    },
    {
      type: "meet", on: "surface", a: { type: "region", region: "indexPadRight", subject }, b: siteAt(prop, "trigger"),
      during: { type: "at", instants: [at(subject, action, event)] },
    },
  ];
}

/** What one shot does to the rifle. */
function shot(subject: string, prop: string): readonly IMotionFeaturePromise[] {
  return [
    ...pressed(subject, prop, "fireRifle", "break"),
    bore(prop, 0, { type: "between", from: at(subject, "fireRifle", "start"), to: at(subject, "fireRifle", "break") }),
    // The kick throws the muzzle up and drives the butt into the shoulder, and the bore comes back.
    bore(prop, SHOULDERS.recoil.rise, { type: "at", instants: [at(subject, "fireRifle", "risen")] }),
    {
      type: "travel", point: siteAt(prop, "butt"), from: at(subject, "fireRifle", "break"), to: at(subject, "fireRifle", "risen"),
      along: AHEAD, maximum: -SITE,
    },
    bore(prop, 0, { type: "at", instants: [{ type: "film", bound: "end" }] }),
  ];
}

/** The muzzle looks straight ahead, raised by these degrees. */
function bore(prop: string, degrees: number, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  const angle: number = (degrees * Math.PI) / 180;
  return {
    type: "faces", point: siteAt(prop, "muzzle"), toward: { x: 0, y: Math.sin(angle), z: Math.cos(angle) }, during,
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
  };
}

/** Metres across the bore of the rifle, whose record reads a calibre of 11.4 mm (Met 1974.10). */
const CALIBRE = 0.0114;

/** Kilograms in a cubic metre of lead. */
const LEAD = 11_340;

/** A lead ball that fills the bore, which leaves by the muzzle. */
function ball(): IAutoMovieMotionPerformance.IProp {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "ball", location: here(), fixed: false,
      subject: AutoMovieArchetypeStageBallProp.create({
        location: here(), id: "ball", diameter: CALIBRE, mass: LEAD * Math.PI * CALIBRE ** 3 / 6,
      }, 1),
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    }),
    mounted: { prop: "rifle", point: "muzzle", offset: { position: { x: 0, y: -0.03, z: 0 }, rotation: IDENTITY } },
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
function rifle(id: string, x: number): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id,
    location: here(),
    subject: AutoMovieArchetypeStagePercussionRifle.create({ location: here(), id: "rifle" }),
    frame: { position: { x: x - 0.2, y: 1.15, z: 0.02 }, rotation: IDENTITY },
    fixed: false,
  });
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

const { SHOULDERS } = AutoMovieMotionHumanRifle;

/** Metres a second at which the ball leaves the muzzle. */
const BALL_SPEED = 290;

/** Metres the trigger is drawn, the travel of the rifle's own trigger. */
const TRIGGER = 0.006;

/** The butt in a shoulder and the bore on a mark far down the range on the line of a level gaze. */
const shouldered = (side: AutoMovieHumanSide, at: keyof typeof SHOULDERS): IAutoMovieMotionFrameTarget =>
  AutoMovieMotionHumanRifle.shouldered(side, {
    type: "proportional", of: { type: "place", name: "shoulder", side }, axes: "world", z: { metres: 100 },
  }, SHOULDERS[at]);

const MAKE_READY: Omit<AutoMovieMotionHumanRifle.IRaise, "rifle"> = {
  goal: shouldered("right", "ready"),
  blade: 20,
  raise: 0.5,
  hold: 0.5,
};

const PRESENTING: Omit<AutoMovieMotionHumanRifle.IRaise, "rifle"> = {
  goal: shouldered("right", "aim"),
  blade: 25,
  raise: 0.6,
  hold: 0.5,
};

const FIRING: Omit<AutoMovieMotionHumanRifle.IDischarge, "rifle"> = {
  goal: shouldered("right", "aim"),
  recoil: shouldered("right", "recoil"),
  blade: 25,
  press: 0.12,
  rise: 0.08,
  recover: 0.25,
  hold: 0.4,
};

const MISFIRING: Omit<AutoMovieMotionHumanRifle.IMisfireRifle, "rifle"> = {
  goal: shouldered("right", "aim"),
  blade: 25,
  press: 0.12,
  hold: 0.4,
  misfire: { goal: shouldered("right", "flinch"), recover: 0.36 },
};

/** The end of the stock at its full depth, from the butt plate on. */
const BUTT: IAutoMoviePhysicalShape = {
  id: "butt", kind: "box", material: "wood",
  halfExtents: {
    x: AutoMovieArchetypeStagePercussionRifle.SIZES.width / 2,
    y: AutoMovieArchetypeStagePercussionRifle.SIZES.depth / 2,
    z: AutoMovieArchetypeStagePercussionRifle.BUILD.butt / 2,
  },
  transform: {
    position: {
      x: 0,
      y: AutoMovieArchetypeStagePercussionRifle.BUILD.comb - AutoMovieArchetypeStagePercussionRifle.SIZES.depth / 2,
      z: AutoMovieArchetypeStagePercussionRifle.BUILD.butt / 2,
    },
    rotation: IDENTITY,
  },
};

/** Metres between the two soldiers' places along the line. */
const FILE = 1;

/** Film second of the word `present`. */
const PRESENT = 4;

/** Film second of the word `fire`. */
const FIRE = 6;
