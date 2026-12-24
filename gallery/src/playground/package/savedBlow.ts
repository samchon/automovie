import type { IAutoMovieMotionHumanWeapon, IAutoMovieMotionTarget } from "@automovie/interface";
import { AutoMovieMotionHumanFrame } from "@automovie/motions";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/**
 * State a blow that was saved with the place it strikes under `at` in its present form.
 *
 * It landed there, brushed past, showed a stated share of its way, or went out at nobody
 * where the place was of kind `none`. A limb that was left out was the technique's own.
 *
 * A present blow has no input for a turn, a jump or a manner, so it strikes without them.
 * It has none for a miss by the width of the limb or an offset in the world either, so it
 * brushes past, the nearest it can state.
 *
 * @param name The name of the saved action.
 * @param saved Its inputs, as the address carries them.
 * @returns The present inputs, with what they leave unstated. The inputs as they were
 *   saved when the action is no such blow.
 */
export function savedBlow(
  name: string, saved: Record<string, unknown>,
): Pick<IPlaygroundComposition.IAction, "params" | "unstated"> {
  const limb: Limb | undefined = BLOWS.get(name);
  const { at, feint, accuracy = "hit", spin, jump, manner, ...rest } = saved as ISavedBlow;
  if (limb === undefined || at === undefined || rest.target !== undefined) return { params: saved };
  const aimed: boolean = feint === undefined && at.kind !== "none";
  const outcome: IAutoMovieMotionHumanWeapon.IOutcome =
    feint !== undefined ? { type: "feint", share: feint }
      : at.kind === "none" ? { type: "extend" }
        : accuracy === "hit" ? { type: "land" } : { type: "graze" };
  const unstated: Readonly<Record<string, unknown>> = {
    ...(spin ? { spin } : {}),
    ...(jump ? { jump } : {}),
    ...(manner === undefined ? {} : { manner }),
    ...(aimed && accuracy !== "hit" && accuracy !== "graze" ? { accuracy } : {}),
  };
  return {
    params: { ...limb(rest.technique), ...rest, target: AutoMovieMotionHumanFrame.of({ target: at }), outcome },
    ...(Object.keys(unstated).length === 0 ? {} : { unstated }),
  };
}

/** What a saved blow carries beside the inputs that kept their names. */
interface ISavedBlow {
  readonly [input: string]: unknown;
  readonly at?: IAutoMovieMotionTarget;
  readonly feint?: number;
  readonly accuracy?: unknown;
  readonly spin?: unknown;
  readonly jump?: unknown;
  readonly manner?: unknown;
}

/** The limb a technique strikes with where the record names none. */
type Limb = (technique: unknown) => Readonly<Partial<Record<"arm" | "hand" | "leg", "lead" | "rear">>>;

const BLOWS: ReadonlyMap<string, Limb> = new Map<string, Limb>([
  ["closeStrike", () => ({ arm: "rear" })],
  ["footStrike", () => ({ leg: "rear" })],
  ["knee", () => ({ leg: "rear" })],
  ["kick", (technique) => ({ leg: technique === "push" ? "lead" : "rear" })],
  ["punch", (technique) => ({ hand: technique === "uppercut" ? "rear" : "lead" })],
  // The name of each of these states its limb.
  ...[
    "jab", "cross", "leadHook", "rearHook", "leadUppercut", "rearUppercut", "chainPunch", "rearChainPunch",
    "backfist", "hammerfist", "palmHeel", "horizontalElbow", "risingElbow", "descendingElbow", "spinningElbow",
    "spinningBackfist", "headbutt", "sideKick", "backKick", "hookKick", "crescentKick", "meiaLuaDeFrente", "armada",
    "axeKick", "stomp", "legSweep", "spinningHookKick", "jumpingSideKick", "roundKick", "switchKick", "pushKick",
    "teep", "leadKnee", "rearKnee",
  ].map((name): [string, Limb] => [name, () => ({})]),
]);
