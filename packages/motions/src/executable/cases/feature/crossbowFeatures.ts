import { AutoMovieArchetypeProjectile, AutoMovieArchetypeStageStockBowProp } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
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
import { AutoMovieMotionHumanCrossbow } from "../../../templates/siege/AutoMovieMotionHumanCrossbow";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import { fliesOff } from "../internal/fliesOff";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { siteAt, UP } from "./workCase";

/**
 * A crossbowman takes the crossbow by its grip, sets the butt in the shoulder
 * with the stock on the mark and shoots: the finger draws the trigger, the
 * string flies home and the bolt goes to the mark, while both hands keep the
 * crossbow through the kick. Spanning by the stirrup holds the foot in it while
 * one hand or both draw the string all its way; spanning by the crank turns it
 * in the hand and draws the string by the crank's share. A loaded bolt's nock
 * sits on the crossbow's and the hand has let the bolt go.
 */
export function crossbowFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "crossbow-aim",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      get composition() {
        return held().play({
          id: "aim",
          location: here(),
          ...AutoMovieMotionHumanCrossbow.aim({
            ...AIMING,
            crossbow: "crossbow",
          }),
        });
      },
      promises: [
        ...gripped("aim", "aimed"),
        onMark({ type: "between", from: at("aim", "aimed"), to: { type: "film", bound: "end" } }),
        {
          type: "apart", a: siteAt("crossbow", "butt"), b: { type: "joint", bone: "rightUpperArm" },
          maximum: 1.1, per: HAND_BREADTHS,
          during: { type: "at", instants: [at("aim", "aimed")] },
        },
      ],
    },
    {
      name: "crossbow-shoot",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      // Spanned beforehand, with a bolt on the string.
      get props() { return [spanned(), onNock()]; },
      get composition() {
        return held()
          .play({
            id: "aim",
            location: here(),
            ...AutoMovieMotionHumanCrossbow.aim({
              ...AIMING,
              crossbow: "crossbow",
            }),
          })
          .play({
            id: "shoot",
            location: here(),
            ...AutoMovieMotionHumanCrossbow.shoot({
              ...SHOOTING,
              crossbow: "crossbow",
              bolt: "bolt",
              speed: BOLT_SPEED,
            }),
          });
      },
      promises: [
        {
          type: "order",
          instants: [at("aim", "aimed"), at("shoot", "break"), at("shoot", "risen")],
        },
        ...gripped("shoot", "risen"),
        // The finger draws the trigger up in a stock that keeps to the mark.
        onMark({ type: "between", from: at("shoot", "start"), to: at("shoot", "break") }),
        {
          type: "travel", point: siteAt("crossbow", "trigger"), from: at("shoot", "start"), to: at("shoot", "break"),
          along: UP, minimum: TRIGGER - SITE, maximum: TRIGGER + SITE,
        },
        {
          type: "meet", on: "surface", a: { type: "region", region: "indexPadRight" }, b: siteAt("crossbow", "trigger"),
          during: { type: "at", instants: [at("shoot", "break")] },
        },
        // The string is home by the top of the kick, and with the stock back on the mark it has gone all its draw.
        {
          type: "stays", point: siteAt("crossbow", "nock"), on: siteAt("crossbow", "butt"),
          during: { type: "between", from: at("shoot", "risen"), to: { type: "film", bound: "end" } },
        },
        {
          type: "travel", point: siteAt("crossbow", "nock"), from: at("shoot", "break"), to: { type: "film", bound: "end" },
          along: AHEAD, minimum: DRAW - SITE, maximum: DRAW + SITE,
        },
        // The bolt leaves for the mark.
        fliesOff("bolt", at("shoot", "break"), AHEAD, BOLT_SPEED, SHOOTING.rise),
        onMark({ type: "at", instants: [{ type: "film", bound: "end" }] }),
      ],
    },
    ...([false, true] as const).map((both): IMotionFeatureCase => ({
      name: both ? "crossbow-span-stirrup-both" : "crossbow-span-stirrup",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [standing()],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "span",
          location: here(),
          ...AutoMovieMotionHumanCrossbow.spanStirrup({
            ...BY_STIRRUP,
            crossbow: "crossbow",
            ...(both ? { both } : {}),
          }),
        });
      },
      promises: [
        { type: "order", instants: [at("span", "draw"), at("span", "spanned")] },
        {
          type: "contact",
          part: "leftFoot",
          with: "crossbow",
          open: true,
          during: { type: "between", from: at("span", "draw"), to: at("span", "spanned") },
        },
        {
          type: "contact",
          part: "rightHand",
          with: "crossbow",
          open: true,
          during: { type: "at", instants: [at("span", "spanned")] },
        },
        // The second hand draws a hand's breadth beside the first.
        ...(both ? [{
          type: "apart", a: { type: "socket", socket: "gripLeft" }, b: { type: "socket", socket: "gripRight" },
          minimum: 0.95, maximum: 1.05, per: HAND_BREADTHS,
          during: { type: "between", from: at("span", "draw"), to: at("span", "spanned") },
        }] as const : []),
        drawn("span", DRAW),
        // The foot holds the bow down while the string comes up.
        {
          type: "stays", point: siteAt("crossbow", "stirrup"), on: { type: "region", region: "soleLeft" },
          during: { type: "between", from: at("span", "draw"), to: at("span", "spanned") },
        },
      ],
    })),
    {
      name: "crossbow-span-cranequin",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      // The last of the crank's turns; the string has come most of its way.
      props: [{ ...crossbow(), travels: { crank: 360 * (TURNS - 1) } }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "span",
          location: here(),
          ...AutoMovieMotionHumanCrossbow.spanCranequin({
            ...BY_CRANEQUIN,
            crossbow: "crossbow",
          }),
        });
      },
      promises: [
        { type: "order", instants: [at("span", "wind"), at("span", "spanned")] },
        {
          type: "contact",
          part: "rightHand",
          with: "crossbow",
          open: true,
          during: { type: "between", from: at("span", "wind"), to: at("span", "spanned") },
        },
        drawn("span", DRAW / TURNS),
      ],
    },
    {
      name: "crossbow-load-bolt",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [crossbow(), bolt()]; },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "load",
        location: here(),
        ...AutoMovieMotionHumanCrossbow.loadBolt({
          crossbow: "crossbow",
          bolt: "bolt",
          hand: "right",
          ...LOADING,
        }),
      }),
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "bolt", site: "nock" },
          b: { type: "site", prop: "crossbow", site: "nock" },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "bolt",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
  ];
}

/** The string's nock has come this many metres from where the film found it when the bow is spanned. */
function drawn(action: string, travel: number): IMotionFeaturePromise {
  return {
    type: "travel",
    point: siteAt("crossbow", "nock"),
    from: { type: "film", bound: "start" },
    to: at(action, "spanned"),
    minimum: travel - Math.min(SITE, travel / 4),
  };
}

/** The stock points straight ahead. */
function onMark(during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return {
    type: "faces", point: siteAt("crossbow", "rail"), toward: AHEAD, during,
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
  };
}

/**
 * The crossbow stood on its stirrup before the left foot, the stock upright
 * and the butt at the top, as a crossbowman sets it to span it by the foot.
 */
function standing(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "crossbow",
    location: here(),
    subject: AutoMovieArchetypeStageStockBowProp.create({
      location: here(),
      id: "crossbow",
      spanning: "stirrup",
      triggerTravel: 0.012,
    }, 1),
    frame: {
      position: { x: 0.1, y: STOCK, z: 0.35 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
    fixed: false,
  });
}

/** A bolt that lies on the rest with its nock on the string. */
function onNock(): IAutoMovieMotionPerformance.IProp {
  return {
    ...lying({ x: 0, y: 0, z: 0 }),
    mounted: { prop: "crossbow", point: "nock", offset: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
  };
}

/** A bolt held in the right hand by the grip ahead of its nock. */
function bolt(): IAutoMovieMotionPerformance.IProp {
  return {
    ...lying({ x: -0.2, y: 0.9, z: 0.3 }),
    held: { subject: "a", side: "right", site: "nockGrip" },
  };
}

/** A bolt after a museum piece, level at a place. */
function lying(position: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "bolt",
    location: here(),
    subject: AutoMovieArchetypeProjectile.create({
      location: here(), id: "bolt", kind: "bolt", model: "nmm11461", headWidth: 0.018, mass: 0.065, pinch: 0.03,
    }, 1),
    frame: { position, rotation: IDENTITY },
    fixed: false,
  });
}

/** The crossbowman stands and takes the crossbow by its grip in the right hand. */
function held(): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: here(),
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: here(),
      ...AutoMovieMotionHumanHandling.pickUp({
        prop: "crossbow",
        handle: "grip",
        hand: "right",
        lift: 0,
        reach: 0.35,
        gripClosed: 0,
      }),
    });
}

/** Both hands hold the crossbow at an instant of an action. */
function gripped(action: string, event: string): readonly IMotionFeaturePromise[] {
  return (["leftHand", "rightHand"] as const).map((part) => ({
    type: "contact", part, kind: "grip", with: "crossbow", open: true,
    during: { type: "at", instants: [at(action, event)] },
  }));
}

/** An event of the crossbowman's action. */
function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
}

/** The butt's height, metres, at which the upright stock stands on the floor. */
const STOCK: number = 0.92;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const LOADING = { carry: 0.45, releaseSeconds: 0.16, release: 0.35, setback: 0.04, retreat: 0.04 } as const;

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/** Metres the trigger is drawn. */
const TRIGGER = 0.012;

/** Metres a second at which the string sends the bolt. */
const BOLT_SPEED = 45;

/** Metres the string of the staged crossbow is drawn. */
const DRAW = 0.1397;

/** Turns of the cranequin's crank that draw it. */
const TURNS = 30;

/** The butt in the right shoulder and the stock on a mark far down the range on the line of a level gaze. */
const shouldered = (at: keyof typeof AutoMovieMotionHumanRifle.SHOULDERS): IAutoMovieMotionFrameTarget =>
  AutoMovieMotionHumanRifle.shouldered("right", {
    type: "proportional", of: { type: "place", name: "shoulder", side: "right" }, axes: "world", z: { metres: 100 },
  }, AutoMovieMotionHumanRifle.SHOULDERS[at]);

const AIMING: Omit<AutoMovieMotionHumanCrossbow.IAim, "crossbow"> = {
  goal: shouldered("aim"),
  at: "butt",
  support: "foreEnd",
  raise: 0.6,
  hold: 0.4,
};

const SHOOTING: Omit<Extract<AutoMovieMotionHumanCrossbow.IShoot, { bolt?: never }>, "crossbow"> = {
  goal: shouldered("aim"),
  recoil: shouldered("recoil"),
  at: "butt",
  support: "foreEnd",
  press: 0.12,
  rise: 0.08,
  recover: 0.25,
};

const BY_STIRRUP: Omit<AutoMovieMotionHumanCrossbow.ISpanStirrup, "crossbow"> = {
  travel: DRAW,
  lean: 45,
  knees: 60,
  approach: 0.5,
  draw: 0.9,
  release: 0.5,
};

const BY_CRANEQUIN: Omit<AutoMovieMotionHumanCrossbow.ISpanCranequin, "crossbow"> = {
  angle: 360,
  approach: 0.5,
  wind: 0.7,
  release: 0.4,
  steady: true,
};

/** A crossbow spanned by its stirrup beforehand, lying at the right hand's reach. */
function spanned(): IAutoMovieMotionPerformance.IProp {
  return {
    ...standing(),
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: IDENTITY },
    travels: { string: DRAW },
  };
}

/** A stock bow lying at the right hand's reach. */
function crossbow(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "crossbow",
    location: here(),
    subject: AutoMovieArchetypeStageStockBowProp.create({
      location: here(),
      id: "crossbow",
      triggerTravel: 0.012,
      spanning: "cranequin",
    }, 1),
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: IDENTITY },
    fixed: false,
  });
}
