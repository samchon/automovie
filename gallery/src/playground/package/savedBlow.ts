import type { IAutoMovieMotionHumanWeapon, IAutoMovieMotionTarget } from "@automovie/interface";
import { AutoMovieMotionHumanFrame } from "@automovie/motions";

/**
 * State a blow that was saved with the place it strikes under `at` in its present form.
 *
 * It landed there, brushed past, showed a stated share of its way, or went out at nobody
 * where the place was of kind `none`. A limb that was left out was the technique's own.
 *
 * @param name The name of the saved action.
 * @param saved Its inputs, as the address carries them.
 * @returns The present inputs. The inputs as they were saved when the action is no such
 *   blow, or when it asks for something a present blow has no input for: a turn, a jump, a
 *   miss by the width of the limb, an offset in the world or a manner. The inventory then
 *   names what they owe.
 */
export function savedBlow(name: string, saved: Record<string, unknown>): Record<string, unknown> {
  const limb: Limb | undefined = BLOWS.get(name);
  const { at, feint, accuracy = "hit", ...rest } = saved as ISavedBlow;
  if (limb === undefined || at === undefined || rest.target !== undefined) return saved;
  if (rest.spin || rest.jump || rest.manner !== undefined || (accuracy !== "hit" && accuracy !== "graze")) return saved;
  const outcome: IAutoMovieMotionHumanWeapon.IOutcome =
    feint !== undefined ? { type: "feint", share: feint }
      : at.kind === "none" ? { type: "extend" }
        : accuracy === "graze" ? { type: "graze" } : { type: "land" };
  const { spin: _spin, jump: _jump, ...present } = rest;
  return { ...limb(present.technique), ...present, target: AutoMovieMotionHumanFrame.of({ target: at }), outcome };
}

/** What a saved blow carries beside the inputs that kept their names. */
interface ISavedBlow {
  readonly [input: string]: unknown;
  readonly at?: IAutoMovieMotionTarget;
  readonly feint?: number;
  readonly accuracy?: unknown;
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
