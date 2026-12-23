import type { IAutoMovieMotionTarget } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { DEFAULT_FLINCH } from "./reactionFeatures";

/** A person gives way to a threat ahead: they lean from it, step aside, or do all of it in a row. */
export function evadeFeatures(): readonly IMotionFeatureCase[] {
  return [
    evading("evade-lean-back", (chain) => chain.play({
      id: "leanBack", location: here(), ...Reaction.leanBack({ ...LEAN, target: THREAT }),
    }), leaned()),
    ...([undefined, 30] as const).map((turn) => evading(`evade-dodge${turn === undefined ? "" : "-turning"}`, (chain) => chain.play({
      id: "dodge", location: here(), ...Reaction.dodge({ ...DODGE, ...(turn === undefined ? {} : { turn }) }),
    }), dodged())),
    evading("evade-startle-to-dodge", (chain) => chain
      .play({ id: "startle", location: here(), ...Reaction.startle({ ...DEFAULT_FLINCH, target: THREAT }) })
      .play({ id: "flinch", location: here(), ...Reaction.flinch({ ...DEFAULT_FLINCH, intensity: 0.6, target: THREAT }) })
      .play({ id: "leanBack", location: here(), ...Reaction.leanBack({ ...LEAN, target: THREAT }) })
      .play({ id: "dodge", location: here(), ...Reaction.dodge(DODGE) }), [
      {
        type: "order",
        instants: [at("startle", "stroke"), at("flinch", "stroke"), at("leanBack", "stroke"), at("dodge", "step1")],
      },
      ...leaned(),
      ...dodged(),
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

/** Both feet come down once, the length asked to the right. */
function dodged(): readonly IMotionFeaturePromise[] {
  const [from, to] = [at("dodge", "start"), at("dodge", "end")];
  return [
    {
      type: "travel", point: { type: "joint", bone: "hips" }, from, to,
      along: { x: -1, y: 0, z: 0 }, minimum: DODGE.length - SITE, maximum: DODGE.length + SITE,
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
const SITE: number = 0.005;
