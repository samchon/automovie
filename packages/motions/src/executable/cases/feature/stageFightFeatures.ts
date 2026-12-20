import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { FamilyCaseKit } from "../FamilyCaseKit";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A staged blow lands where it is aimed: the hand's own skin meets the region
 * of the partner it is aimed at when the blow is ready. The partner stands
 * 0.52 m ahead facing the actor, as the bar-fight scene spaces them, and
 * reacts on the same ready.
 */
export function stageFightFeatures(): readonly IMotionFeatureCase[] {
  return [
    blow("slap", {
      blow: row(AutoMovieMotionHumanStageFight.slap, {
        target: on("b", "jawLeft"),
      }),
      react: row(AutoMovieMotionHumanReaction.slapped, {
        target: on("a", "palmRight"),
      }),
      hand: "palmRight",
      region: "jawLeft",
    }),
    blow("backhand", {
      blow: row(AutoMovieMotionHumanStageFight.backhand, {
        target: on("b", "jawRight"),
      }),
      react: row(AutoMovieMotionHumanReaction.slapped, {
        target: on("a", "palmRight"),
      }),
      hand: "handBackRight",
      region: "jawRight",
    }),
    blow("poke", {
      blow: row(AutoMovieMotionHumanStageFight.poke, {
        target: on("b", "sternum"),
        count: 2,
      }),
      react: row(AutoMovieMotionHumanReaction.leanBack, {
        target: on("a", "palmRight"),
      }),
      hand: "indexPadRight",
      region: "sternum",
    }),
    blow("shove", {
      blow: row(AutoMovieMotionHumanStageFight.shove, {
        target: on("b", "sternum"),
      }),
      react: row(AutoMovieMotionHumanReaction.leanBack, {
        target: on("a", "palmRight"),
      }),
      hand: "palmRight",
      region: "sternum",
    }),
    // The staged versions stay clear of the partner: the stage slap passes the
    // jaw half the striker's hand length off it, and the palm strike and the
    // headbutt stop short of the target at a share of their delivery, which
    // states no distance, so they promise only that they never touch.
    clear("stage-slap", {
      blow: row(AutoMovieMotionHumanStageFight.stageSlap, {
        target: on("b", "jawLeft"),
      }),
      hand: "palmRight",
      region: "jawLeft",
      distance: SLAP,
      from: "ready",
      to: "strokeEnd",
      pass: FamilyCaseKit.body("m-average").body.measure.hand / 2,
    }),
    clear("stage-palm-strike", {
      blow: row(AutoMovieMotionHumanStageFight.stagePalmStrike, {
        at: on("b", "sternum"),
      }),
      hand: "palmRight",
      region: "sternum",
      distance: STRIKE,
      from: "launch",
      to: "recovered",
    }),
    clear("stage-headbutt", {
      blow: row(AutoMovieMotionHumanStageFight.stageHeadbutt, {
        at: on("b", "noseBridge"),
      }),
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
    pass?: number;
  },
): IMotionFeatureCase {
  const event = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: name,
  });
  const a: IMotionFeaturePoint = { type: "region", subject: "a", region: staged.hand };
  const b: IMotionFeaturePoint = { type: "region", subject: "b", region: staged.region };
  return {
    name: `stagefight-${name}`,
    location: { file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 131, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: staged.distance }, yaw: 180 },
    ],
    composition: [staged.blow("a", name), AutoMovieMotionHumanChain.subject("b")],
    promises: [
      {
        type: "apart",
        a,
        b,
        during: { type: "between", from: event(staged.from), to: event(staged.to) },
        minimum:
          staged.pass === undefined
            ? AutoMovieGeometryFilmToleranceOperations.FILM_SITE
            : staged.pass - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      ...(staged.pass === undefined
        ? []
        : [
            {
              type: "apart",
              a,
              b,
              during: { type: "at", instants: [event(staged.from)] },
              maximum: staged.pass + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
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
    location: { file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 179, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      {
        subject: "b",
        body: "m-average",
        at: { x: 0, y: 0, z: 0.52 },
        yaw: 180,
      },
    ],
    composition: [
      staged.blow("a", name),
      staged.react("b", "reaction").sync({
        type: "instant", performer: "a", anchor: name, calls: [], iterations: [], name: "ready",
      }),
    ],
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
function row<P extends object>(
  template: (params: P) => Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
  params: P,
): Row {
  return (subject, name) =>
    AutoMovieMotionHumanChain.subject(subject).play({
      id: name,
      location: { file: "packages/motions/src/executable/cases/feature/stageFightFeatures.ts", line: 223, column: 7 },
      ...template(params),
    });
}

/** A person's region as a target. */
function on(
  subject: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionTarget {
  return { kind: "person", subject, region };
}
