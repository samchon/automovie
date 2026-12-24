import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieMotionTarget } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStrike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import { strikeStage } from "../stage/strikeStage";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { DEFAULT_FLINCH } from "./reactionFeatures";

/** A person gives way to a threat ahead: they lean from it, step aside, or do all of it in a row. */
export function evadeFeatures(): readonly IMotionFeatureCase[] {
  return [
    evading("evade-lean-back", (chain) => chain.play({
      id: "leanBack", location: here(), ...Reaction.leanBack({ ...LEAN, target: THREAT }),
    }), leaned()),
    ...([
      ["evade-dodge", "right", undefined], ["evade-dodge-turning", "right", 30],
      ["evade-dodge-left", "left", undefined], ["evade-dodge-left-turning", "left", -30],
    ] as const).map(([name, side, turn]) => evading(name, (chain) => chain.play({
      id: "dodge", location: here(), ...Reaction.dodge({ ...DODGE, side, ...(turn === undefined ? {} : { turn }) }),
    }), [...dodged(side), faced(turn ?? 0)])),
    ...(["left", "right"] as const).map((side) => evading(`evade-dodge-guarded-${side}`, (chain) => chain
      .play({ id: "guard", location: here(), ...AutoMovieMotionHumanStrike.guard({ ...strikeStage.guard("left"), hold: 0.4 }) })
      .play({ id: "dodge", location: here(), ...Reaction.dodge({ ...DODGE, side }) }), [
      {
        type: "travel", point: { type: "joint", bone: "hips" }, from: at("dodge", "start"), to: at("dodge", "end"),
        measure: "floor", minimum: DODGE.length - SITE, maximum: DODGE.length + SITE,
      },
      // The gloves the guard raised stay before the chin all the way.
      ...(["palmLeft", "palmRight"] as const).map((palm): IMotionFeaturePromise => ({
        type: "apart", a: { type: "region", region: palm }, b: { type: "region", region: "chin" },
        maximum: 3.85, per: HAND_BREADTHS,
        during: { type: "between", from: at("dodge", "start"), to: at("dodge", "end") },
      })),
      { type: "end", base: "standing" },
    ])),
    evading("evade-startle-to-dodge", (chain) => chain
      .play({ id: "startle", location: here(), ...Reaction.startle({ ...DEFAULT_FLINCH, target: THREAT }) })
      .play({ id: "flinch", location: here(), ...Reaction.flinch({ ...DEFAULT_FLINCH, intensity: 0.6, target: THREAT }) })
      .play({ id: "leanBack", location: here(), ...Reaction.leanBack({ ...LEAN, target: THREAT }) })
      .play({ id: "dodge", location: here(), ...Reaction.dodge({ ...DODGE, side: "right" }) }), [
      {
        type: "order",
        instants: [at("startle", "stroke"), at("flinch", "stroke"), at("leanBack", "stroke"), at("dodge", "step1")],
      },
      ...leaned(),
      ...dodged("right"),
    ]),
  ];
}

function evading(
  name: string,
  play: (chain: ReturnType<typeof AutoMovieMotionHumanChain.subject>) => ReturnType<typeof AutoMovieMotionHumanChain.subject>,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: play(AutoMovieMotionHumanChain.subject("a")),
    promises,
  };
}

/** The head goes away from the threat by more than the hips do. */
function leaned(): readonly IMotionFeaturePromise[] {
  const [from, to] = [at("leanBack", "start"), at("leanBack", "stroke")];
  return [
    { type: "order", instants: [from, to] },
    {
      type: "travel", point: { type: "joint", bone: "head" }, from, to,
      along: { x: 0, y: 0, z: -1 }, minimum: LEAN.shift + SITE,
    },
    {
      type: "travel", point: { type: "joint", bone: "hips" }, from, to,
      along: { x: 0, y: 0, z: -1 }, minimum: LEAN.shift - SITE, maximum: LEAN.shift + SITE,
    },
  ];
}

/** The chest ends turned by these degrees toward the left. */
function faced(turn: number): IMotionFeaturePromise {
  const bearing: number = turn * Math.PI / 180;
  return {
    type: "aim", bone: "chest", at: { type: "world", point: { x: 1e6 * Math.sin(bearing), y: 0, z: 1e6 * Math.cos(bearing) } },
    during: { type: "at", instants: [at("dodge", "end")] },
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
  };
}

/** Both feet come down once, the length asked to that side. */
function dodged(side: AutoMovieHumanSide): readonly IMotionFeaturePromise[] {
  const [from, to] = [at("dodge", "start"), at("dodge", "end")];
  return [
    {
      type: "travel", point: { type: "joint", bone: "hips" }, from, to,
      along: { x: side === "left" ? 1 : -1, y: 0, z: 0 }, minimum: DODGE.length - SITE, maximum: DODGE.length + SITE,
    },
    { type: "end", base: "standing" },
  ];
}

function at(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action, event };
}

/** A blow at the height of the head, one metre ahead. */
const THREAT: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: { x: 0, y: 1.6, z: 1 } };

const LEAN = { lean: 14, shift: 0.06, rise: 0.2, hold: 0.15, recover: 0.4 } as const;

const DODGE = { length: 0.3, leadSeconds: 0.25, followSeconds: 0.3 } as const;

/** Metres a displayed place may lie from where it was asked. */
const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
