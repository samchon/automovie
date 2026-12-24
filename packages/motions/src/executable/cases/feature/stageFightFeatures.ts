import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { captureBody } from "../captureBody";
import { requireValue } from "../requireValue";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Contact = Omit<AutoMovieMotionHumanStageFight.IContact, "hand" | "target">;
type Feint = Omit<AutoMovieMotionHumanStageFight.IFeint, "at">;
type Head = Omit<AutoMovieMotionHumanReaction.IHead, "target">;
type Trunk = Omit<AutoMovieMotionHumanReaction.ITrunk, "target">;

interface IFightStage {
  slap?: { timing: Contact; reaction: Head };
  backhand?: { timing: Contact; reaction: Head };
  poke?: { timing: Contact; away: IAutoMovieMotionFrameTarget; reaction: Trunk };
  shove?: { timing: Contact; reaction: Trunk };
  stageSlap?: Contact;
  stagePalmStrike?: Feint;
  stageHeadbutt?: Feint;
}

/**
 * A staged blow lands where it is aimed: the hand's own skin meets the region
 * of the partner it is aimed at when the blow is ready. The partner stands
 * 0.52 m ahead facing the actor, as the bar-fight scene spaces them, and
 * reacts on the same ready.
 */
export function stageFightFeatures(stage: IFightStage = {}): readonly IMotionFeatureCase[] {
  return [
    blow("slap", {
      blow: row(() => AutoMovieMotionHumanStageFight.slap({
        ...(stage.slap ?? DEFAULT_SLAP).timing,
        hand: "right", target: { type: "site", entity: "b", site: "jawLeft" },
      })),
      react: row(() => AutoMovieMotionHumanReaction.slapped({
        ...(stage.slap ?? DEFAULT_SLAP).reaction,
        target: { kind: "person", subject: "a", region: "palmRight" },
      })),
      hand: "palmRight",
      region: "jawLeft",
    }),
    blow("backhand", {
      blow: row(() => AutoMovieMotionHumanStageFight.backhand({
        ...(stage.backhand ?? DEFAULT_BACKHAND).timing,
        hand: "right", target: { type: "site", entity: "b", site: "jawRight" },
      })),
      react: row(() => AutoMovieMotionHumanReaction.slapped({
        ...(stage.backhand ?? DEFAULT_BACKHAND).reaction,
        target: { kind: "person", subject: "a", region: "palmRight" },
      })),
      hand: "handBackRight",
      region: "jawRight",
    }),
    blow("poke", {
      blow: row(() => AutoMovieMotionHumanStageFight.poke({
        ...(stage.poke ?? DEFAULT_POKE).timing,
        count: 2, away: (stage.poke ?? DEFAULT_POKE).away,
        hand: "right", target: { type: "site", entity: "b", site: "sternum" },
      })),
      react: row(() => AutoMovieMotionHumanReaction.leanBack({
        ...(stage.poke ?? DEFAULT_POKE).reaction,
        target: { kind: "person", subject: "a", region: "indexTipRight" },
      })),
      hand: "indexTipRight",
      region: "sternum",
      // The finger comes off the chest and back to it, once for each poke but the last.
      also: [{
        type: "swings", point: { type: "region", subject: "a", region: "indexTipRight" }, along: { x: 0, y: 0, z: -1 }, count: 1, least: 0.04,
        during: {
          type: "between", from: { type: "event", subject: "a", event: "ready", action: "poke" },
          to: { type: "event", subject: "a", event: "relax", action: "poke" },
        },
      }],
    }),
    blow("shove", {
      blow: row(() => AutoMovieMotionHumanStageFight.shove({
        ...(stage.shove ?? DEFAULT_SHOVE).timing,
        hand: "right", target: { type: "site", entity: "b", site: "sternum" },
      })),
      react: row(() => AutoMovieMotionHumanReaction.leanBack({
        ...(stage.shove ?? DEFAULT_SHOVE).reaction,
        target: { kind: "person", subject: "a", region: "palmRight" },
      })),
      hand: "palmRight",
      region: "sternum",
    }),
    // Both palms on the two sides of the chest.
    blow("shove-both", {
      blow: row(() => AutoMovieMotionHumanStageFight.shove({
        ...(stage.shove ?? DEFAULT_SHOVE).timing,
        hand: "right",
        target: { type: "site", entity: "b", site: "shoulderLeft" }, other: { type: "site", entity: "b", site: "shoulderRight" },
      })),
      react: row(() => AutoMovieMotionHumanReaction.leanBack({
        ...(stage.shove ?? DEFAULT_SHOVE).reaction,
        target: { kind: "person", subject: "a", region: "palmRight" },
      })),
      hand: "palmRight",
      region: "shoulderLeft",
      also: [{
        type: "meet", a: { type: "region", subject: "a", region: "palmLeft" }, b: { type: "region", subject: "b", region: "shoulderRight" },
        during: { type: "at", instants: [{ type: "event", subject: "a", event: "ready", action: "shove-both" }] },
      }],
    }),
    // The staged versions stay clear of the partner: the stage slap passes the
    // jaw half the striker's hand length off it, and the palm strike and the
    // headbutt stop short of the target at a share of their delivery, which
    // states no distance, so they promise only that they never touch.
    clear("stage-slap", {
      blow: row(() => AutoMovieMotionHumanStageFight.stageSlap({
        ...(stage.stageSlap ?? DEFAULT_CONTACT),
        hand: "right", target: { type: "site", entity: "b", site: "jawLeft" },
      })),
      hand: "palmRight",
      region: "jawLeft",
      distance: SLAP,
      from: "ready",
      to: "strokeEnd",
      miss: 0.5,
    }),
    // For a camera at the side, a whole hand off it.
    clear("stage-slap-wide", {
      blow: row(() => AutoMovieMotionHumanStageFight.stageSlap({
        ...(stage.stageSlap ?? DEFAULT_CONTACT), miss: 1,
        hand: "right", target: { type: "site", entity: "b", site: "jawLeft" },
      })),
      hand: "palmRight",
      region: "jawLeft",
      distance: SLAP,
      from: "ready",
      to: "strokeEnd",
      miss: 1,
    }),
    clear("stage-palm-strike", {
      blow: row(() => AutoMovieMotionHumanStageFight.stagePalmStrike({
        ...(stage.stagePalmStrike ?? DEFAULT_FEINT),
        hand: "right", at: { type: "site", entity: "b", site: "sternum" },
      })),
      hand: "palmRight",
      region: "sternum",
      distance: STRIKE,
      from: "launch",
      to: "recovered",
      nearer: 0.15,
    }),
    clear("stage-headbutt", {
      blow: row(() => AutoMovieMotionHumanStageFight.stageHeadbutt({
        ...(stage.stageHeadbutt ?? DEFAULT_FEINT),
        at: { type: "site", entity: "b", site: "noseBridge" },
      })),
      hand: "forehead",
      region: "noseBridge",
      distance: SLAP,
      from: "launch",
      to: "recovered",
      nearer: 0.05,
    }),
  ];
}

/**
 * One staged blow that never touches: from one of its events to another, the
 * striking skin stays more than the site tolerance from the partner's region.
 * A blow that passes the region a stated distance off it stays at least that
 * far, less the site tolerance, and passes within the site tolerance of it at
 * its first event, where a landing blow would touch. A feint comes nearer by some
 * metres until it is shown.
 */
function clear(
  name: string,
  staged: {
    blow: Row;
    hand: AutoMovieHumanoidRegion;
    region: AutoMovieHumanoidRegion;
    distance: number;
    from: string;
    to: string;
    /** The distance off the region, in lengths of the hand. */
    miss?: number;
    /** Metres the blow comes nearer until it is shown. */
    nearer?: number;
  },
): IMotionFeatureCase {
  const event = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: name,
  });
  let pass: number | undefined;
  function off(hands: number): number {
    if (pass !== undefined) return pass;
    const compiler = new AutoMovieCompiler();
    try {
      const body = captureBody("m-average", here());
      pass = hands * requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "hand" }));
      return pass;
    } finally {
      compiler.close();
    }
  }
  const a: IMotionFeaturePoint = { type: "region", subject: "a", region: staged.hand };
  const b: IMotionFeaturePoint = { type: "region", subject: "b", region: staged.region };
  return {
    name: `stagefight-${name}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: staged.distance }, yaw: 180 },
    ],
    get composition() {
      return [
        staged.blow("a", name),
        AutoMovieMotionHumanChain.subject("b").play({
          id: "stand",
          location: here(),
          ...AutoMovieMotionHumanEveryday.stand({ hold: 2 }),
        }),
      ];
    },
    promises: [
      {
        type: "apart",
        a,
        b,
        during: { type: "between", from: event(staged.from), to: event(staged.to) },
        get minimum() {
          return staged.miss !== undefined
            ? off(staged.miss) - AutoMovieGeometryFilmToleranceOperations.FILM_SITE
            : AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
        },
      },
      ...(staged.nearer === undefined ? [] : [{
        type: "travel", point: a, from: event("launch"), to: event("shown"), along: { x: 0, y: 0, z: 1 }, minimum: staged.nearer,
      } as const]),
      ...(staged.miss === undefined
        ? []
        : [
            {
              type: "apart",
              a,
              b,
              during: { type: "at", instants: [event(staged.from)] },
              get maximum() { return off(staged.miss ?? 0) + AutoMovieGeometryFilmToleranceOperations.FILM_SITE; },
            } as const,
          ]),
    ],
  };
}

/** The partner's distance for a slap and a headbutt, as the bar fight spaces them, and for a palm strike. */
const SLAP: number = 0.52;
const STRIKE: number = 0.9;

/** One staged blow and the partner's reaction to it. */
function blow(
  name: string,
  staged: {
    blow: Row;
    react: Row;
    hand: AutoMovieHumanoidRegion;
    region: AutoMovieHumanoidRegion;
    /** What else this blow shows. */
    also?: readonly IMotionFeaturePromise[];
  },
): IMotionFeatureCase {
  return {
    name: `stagefight-${name}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      {
        subject: "b",
        body: "m-average",
        at: { x: 0, y: 0, z: 0.52 },
        yaw: 180,
      },
    ],
    get composition() {
      return [
        staged.blow("a", name),
        staged.react("b", "reaction").sync({
          type: "instant", performer: "a", anchor: name, calls: [], iterations: [], name: "ready",
        }),
      ];
    },
    promises: [
      {
        type: "meet",
        a: { type: "region", subject: "a", region: staged.hand },
        b: { type: "region", subject: "b", region: staged.region },
        during: {
          type: "at",
          instants: [{ type: "event", subject: "a", event: "ready", action: name }],
        },
      },
      ...(staged.also ?? []),
    ],
  };
}

/** A row of a template with its parameters, added to a new chain of a subject. */
type Row = (
  subject: string,
  name: string,
) => AutoMovieMotionHumanChainCore;

/** One template with its parameters, each checked against the other. */
function row(
  template: () => IAutoMovieMotionHumanPlay,
): Row {
  return (subject, name) =>
    AutoMovieMotionHumanChain.subject(subject).play({
      id: name,
      location: here(),
      ...template(),
    });
}

const DEFAULT_CONTACT: Contact = { approach: 0.35, hold: 0.2, withdraw: 0.4, delay: 0.15 };
const DEFAULT_HEAD_REACTION: Head = { yaw: 28, roll: 10, rise: 0.18, hold: 0.15, recover: 0.4 };
const DEFAULT_TRUNK_REACTION: Trunk = { lean: 14, shift: 0.06, rise: 0.2, hold: 0.15, recover: 0.4 };

const DEFAULT_SLAP: NonNullable<IFightStage["slap"]> = {
  timing: DEFAULT_CONTACT,
  reaction: DEFAULT_HEAD_REACTION,
};

const DEFAULT_BACKHAND: NonNullable<IFightStage["backhand"]> = {
  timing: DEFAULT_CONTACT,
  reaction: DEFAULT_HEAD_REACTION,
};

const DEFAULT_POKE: NonNullable<IFightStage["poke"]> = {
  timing: { approach: 0.35, hold: 0.5, withdraw: 0.4, delay: 0.15 },
  away: {
    type: "offset",
    of: { type: "site", entity: "b", site: "sternum" },
    transform: { position: { x: 0, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
  reaction: DEFAULT_TRUNK_REACTION,
};

const DEFAULT_SHOVE: NonNullable<IFightStage["shove"]> = {
  timing: DEFAULT_CONTACT,
  reaction: DEFAULT_TRUNK_REACTION,
};

const DEFAULT_FEINT: Feint = {
  share: 0.65,
  delivery: 0.3,
  recovery: 0.4,
  speed: 4,
};
