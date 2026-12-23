import { AutoMovieArchetypeProjectile, AutoMovieArchetypeStageStockBowProp } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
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
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { siteAt, UP } from "./workCase";

interface ICrossbowStage {
  bolt?: IAutoMovieModelDeclaration;
  pickUp?: Pick<AutoMovieMotionHumanHandling.IPickUp, "reach" | "gripClosed">;
  loadBolt?: Pick<AutoMovieMotionHumanCrossbow.ILoadBolt, "carry" | "releaseSeconds" | "release" | "setback" | "retreat">;
  aim?: Omit<AutoMovieMotionHumanCrossbow.IAim, "crossbow">;
  shoot?: Omit<Extract<AutoMovieMotionHumanCrossbow.IShoot, { bolt?: never }>, "crossbow">;
  spanStirrup?: Omit<AutoMovieMotionHumanCrossbow.ISpanStirrup, "crossbow">;
  spanCranequin?: Omit<AutoMovieMotionHumanCrossbow.ISpanCranequin, "crossbow">;
}

/**
 * A crossbowman takes the crossbow by its grip, sets the butt in the shoulder
 * with the stock on the mark and shoots: the finger draws the trigger, the
 * string flies home and the bolt goes to the mark, while both hands keep the
 * crossbow through the kick. Spanning by the stirrup holds the foot in it while
 * one hand or both draw the string all its way; spanning by the crank turns it
 * in the hand and draws the string by the crank's share. A loaded bolt's nock
 * sits on the crossbow's and the hand has let the bolt go.
 */
export function crossbowFeatures(stage: ICrossbowStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "crossbow-aim",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      props: [crossbow()],
      get composition() {
        return held(stage).play({
          id: "aim",
          location: here(),
          ...AutoMovieMotionHumanCrossbow.aim({
            ...(stage.aim ?? DEFAULT_AIM),
            crossbow: "crossbow",
          }),
        });
      },
      promises: [
        ...gripped("aim", "aimed"),
        onMark({ type: "between", from: at("aim", "aimed"), to: { type: "film", bound: "end" } }),
        {
          type: "apart", a: siteAt("crossbow", "butt"), b: { type: "joint", bone: "rightUpperArm" }, maximum: 0.1,
          during: { type: "at", instants: [at("aim", "aimed")] },
        },
      ],
    },
    {
      name: "crossbow-shoot",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      // Spanned beforehand, with a bolt on the string.
      get props() { return [spanned(), onNock(stage.bolt ?? DEFAULT_BOLT_MODEL)]; },
      get composition() {
        return held(stage)
          .play({
            id: "aim",
            location: here(),
            ...AutoMovieMotionHumanCrossbow.aim({
              ...(stage.aim ?? DEFAULT_AIM),
              crossbow: "crossbow",
            }),
          })
          .play({
            id: "shoot",
            location: here(),
            ...AutoMovieMotionHumanCrossbow.shoot({
              ...(stage.shoot ?? DEFAULT_SHOOT),
              crossbow: "crossbow",
              bolt: "bolt",
              speed: 45,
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
        // The string flies home by the top of the kick, faster than the stock comes back.
        {
          type: "travel", point: siteAt("crossbow", "nock"), from: at("shoot", "break"), to: at("shoot", "risen"),
          along: AHEAD, minimum: 0.75 * DRAW,
        },
        // The bolt leaves for the mark.
        {
          type: "travel", point: { type: "root", subject: "bolt" }, from: at("shoot", "break"), to: at("shoot", "risen"),
          along: AHEAD, minimum: 2,
        },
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
            ...(stage.spanStirrup ?? DEFAULT_SPAN_STIRRUP),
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
        // The second hand draws beside the first.
        ...(both ? [{
          type: "apart", a: { type: "socket", socket: "gripLeft" }, b: { type: "socket", socket: "gripRight" }, maximum: 0.15,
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
            ...(stage.spanCranequin ?? DEFAULT_SPAN_CRANEQUIN),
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
      get props() {
        return [
          crossbow(),
          bolt(stage.bolt ?? DEFAULT_BOLT_MODEL),
        ];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "load",
        location: here(),
        ...AutoMovieMotionHumanCrossbow.loadBolt({
          crossbow: "crossbow",
          bolt: "bolt",
          hand: "right",
          ...(stage.loadBolt ?? LOAD_BOLT_TIMING),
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
  return { type: "faces", point: siteAt("crossbow", "rail"), toward: AHEAD, maximum: 2, during };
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
function onNock(subject: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "bolt",
      location: here(),
      subject,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      fixed: false,
    }),
    mounted: { prop: "crossbow", point: "nock", offset: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
  };
}

/** A bolt held in the right hand by the grip ahead of its nock. */
function bolt(subject: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "bolt",
      location: here(),
      subject,
      frame: { position: { x: -0.2, y: 0.9, z: 0.3 }, rotation: IDENTITY },
      fixed: false,
    }),
    held: { subject: "a", side: "right", site: "nockGrip" },
  };
}

/** The crossbowman stands and takes the crossbow by its grip in the right hand. */
function held(stage: ICrossbowStage): AutoMovieMotionHumanChainCore {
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
        ...(stage.pickUp ?? PICK_UP_TIMING),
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

const PICK_UP_TIMING = { reach: 0.35, gripClosed: 0 } as const;

const LOAD_BOLT_TIMING = { carry: 0.45, releaseSeconds: 0.16, release: 0.35, setback: 0.04, retreat: 0.04 } as const;

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/** Metres the trigger is drawn. */
const TRIGGER = 0.012;

/** Metres the string of the staged crossbow is drawn. */
const DRAW = 0.1397;

/** Turns of the cranequin's crank that draw it. */
const TURNS = 30;

/** The butt in the right shoulder and the stock on a mark far down the range on the line of a level gaze. */
const shouldered = (at: keyof typeof AutoMovieMotionHumanRifle.SHOULDERS): IAutoMovieMotionFrameTarget =>
  AutoMovieMotionHumanRifle.shouldered("right", {
    type: "proportional", of: { type: "place", name: "shoulder", side: "right" }, axes: "world", z: { metres: 100 },
  }, AutoMovieMotionHumanRifle.SHOULDERS[at]);

const DEFAULT_AIM: NonNullable<ICrossbowStage["aim"]> = {
  goal: shouldered("aim"),
  at: "butt",
  support: "foreEnd",
  raise: 0.6,
  hold: 0.4,
};

const DEFAULT_SHOOT: NonNullable<ICrossbowStage["shoot"]> = {
  goal: shouldered("aim"),
  recoil: shouldered("recoil"),
  at: "butt",
  support: "foreEnd",
  press: 0.12,
  rise: 0.08,
  recover: 0.25,
};

const DEFAULT_SPAN_STIRRUP: NonNullable<ICrossbowStage["spanStirrup"]> = {
  travel: DRAW,
  lean: 45,
  knees: 60,
  approach: 0.5,
  draw: 0.9,
  release: 0.5,
};

const DEFAULT_SPAN_CRANEQUIN: NonNullable<ICrossbowStage["spanCranequin"]> = {
  angle: 360,
  approach: 0.5,
  wind: 0.7,
  release: 0.4,
  steady: true,
};

const BOLT_LOCATION = here();

const DEFAULT_BOLT_MODEL: IAutoMovieModelDeclaration = AutoMovieArchetypeProjectile.create({
  location: BOLT_LOCATION,
  kind: "bolt",
  model: "nmm11461",
  headWidth: 0.018,
  mass: 0.065,
  pinch: 0.03,
  id: "bolt",
}, 1);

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
