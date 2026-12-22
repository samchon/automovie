import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { captureBody } from "../captureBody";
import { requireValue } from "../requireValue";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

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
      halfHand: true,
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
    }),
  ];
}

/**
 * One staged blow that never touches: from one of its events to another, the
 * striking skin stays more than the site tolerance from the partner's region.
 * A blow that passes the region a stated distance off it stays at least that
 * far, less the site tolerance, and passes within the site tolerance of it at
 * its first event, where a landing blow would touch.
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
    halfHand?: true;
  },
): IMotionFeatureCase {
  const event = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: name,
  });
  let pass: number | undefined;
  function halfHand(): number {
    if (pass !== undefined) return pass;
    const compiler = new AutoMovieCompiler();
    try {
      const body = captureBody("m-average", {
        file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 160, column: 7,
      });
      pass = requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "hand" })) / 2;
      return pass;
    } finally {
      compiler.close();
    }
  }
  const a: IMotionFeaturePoint = { type: "region", subject: "a", region: staged.hand };
  const b: IMotionFeaturePoint = { type: "region", subject: "b", region: staged.region };
  return {
    name: `stagefight-${name}`,
    location: { file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 172, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: staged.distance }, yaw: 180 },
    ],
    get composition() {
      return [
        staged.blow("a", name),
        AutoMovieMotionHumanChain.subject("b").play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 180, column: 11 },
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
          return staged.halfHand
            ? halfHand() - AutoMovieGeometryFilmToleranceOperations.FILM_SITE
            : AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
        },
      },
      ...(!staged.halfHand
        ? []
        : [
            {
              type: "apart",
              a,
              b,
              during: { type: "at", instants: [event(staged.from)] },
              get maximum() { return halfHand() + AutoMovieGeometryFilmToleranceOperations.FILM_SITE; },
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
  },
): IMotionFeatureCase {
  return {
    name: `stagefight-${name}`,
    location: { file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 221, column: 5 },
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
  template: () => Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
): Row {
  return (subject, name) =>
    AutoMovieMotionHumanChain.subject(subject).play({
      id: name,
      location: { file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 266, column: 7 },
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
