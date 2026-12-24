import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";
import type { AutoMovieMotionHumanHandling as Handling, AutoMovieMotionHumanTool as Tool } from "@automovie/motions";
import { AutoMovieMotionHumanSocial } from "@automovie/motions";

import type { MotionInventory } from "../../motions/package/MotionInventory";
import { SCENE_GESTURES } from "../../scenes/data/SCENE_GESTURES";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { savedBlow } from "./savedBlow";
import { SavedWorkMotions } from "./SavedWorkMotions";

/**
 * Motions of saved compositions under names, instants or inputs the inventory no
 * longer has.
 *
 * An address outlives a renamed motion. Each earlier name leads to the one public
 * template that plays the same motion, with what the address carries for it, and each
 * earlier instant to the one that means the same in it. An input that a present name
 * asks for and did not ask for earlier has the value it was fixed at then.
 * The earlier names are no inventory names: nothing new is authored, listed or
 * profiled under them.
 */
export namespace SavedMotionNames {
  /**
   * Resolve every action, overlay, mutual action and cue of a saved composition.
   *
   * @param saved The composition as the address carries it.
   * @returns The same composition under present names, inputs and instants. Whatever
   *   was saved under a present name stays as it is.
   */
  export function composition(saved: IPlaygroundComposition): IPlaygroundComposition {
    const instants: Map<string, Instants> = new Map();
    function index(actions: readonly IPlaygroundComposition.IAction[]): void {
      for (const { name, anchor, params, over } of actions) {
        const own: Instants | undefined = anchor === undefined ? undefined : present(name, params)?.instants;
        if (anchor !== undefined && own !== undefined) instants.set(anchor, own);
        if (over !== undefined) index(over);
      }
    }
    for (const { actions } of saved.performers) index(actions);
    const resolved: IPlaygroundComposition = {
      ...saved,
      performers: saved.performers.map((performer) => ({ ...performer, actions: performer.actions.map(action) })),
      mutuals: saved.mutuals.map(mutual),
    };
    return instants.size === 0 ? resolved : cues(resolved, instants) as IPlaygroundComposition;
  }

  /**
   * Resolve a saved action and the actions performed over it.
   *
   * @param saved The action as the address carries it.
   * @returns The same action under its present name and inputs, cut and aligned at the
   *   present names of its own instants. Its anchor stays, and so does the instant of
   *   another action that it waits for, which {@link composition} resolves.
   */
  export function action(saved: IPlaygroundComposition.IAction): IPlaygroundComposition.IAction {
    const over = saved.over === undefined ? {} : { over: saved.over.map(action) };
    const resolved = present(saved.name, saved.params);
    if (resolved === null) return { ...saved, ...over, params: savedBlow(saved.name, owed(OWED_ACTIONS, saved)) };
    const { action: { name, params }, instants: own = {} } = resolved;
    const { until, sync } = saved;
    return {
      ...saved,
      ...over,
      name,
      params: { ...params },
      ...(until?.type === "event" ? { until: { ...until, event: own[until.event] ?? until.event } } : {}),
      ...(sync?.align === undefined ? {} : { sync: { ...sync, align: own[sync.align] ?? sync.align } }),
    };
  }

  /**
   * Resolve a saved mutual action.
   *
   * An earlier round of rock, paper, scissors named no signs: both players shook the
   * right fist three times and never opened it. That is a tie of two rocks, and it
   * is played as one. The places of the fists are those of the present open round.
   * A clasp or a wrestle that named no hand was one of right hands.
   *
   * @param mutual The mutual action as the address carries it.
   * @returns The same action with the inputs its template reads now, or the action
   *   itself when it already has them.
   */
  export function mutual(mutual: IPlaygroundComposition.IMutual): IPlaygroundComposition.IMutual {
    if (mutual.name !== "rockPaperScissors" || !("strokes" in mutual.params)) {
      const params: Record<string, unknown> = owed(OWED_MUTUALS, mutual);
      return params === mutual.params ? mutual : { ...mutual, params };
    }
    const { approach, hold, withdraw } = mutual.params as ISavedRound;
    const { pumps, raised, lowered, seconds } = AutoMovieMotionHumanSocial.ROUNDS.open;
    const fist = { side: "right", sign: "rock" } as const;
    return {
      ...mutual,
      params: {
        pumps,
        raised,
        lowered,
        seconds: {
          ...seconds,
          ...(approach === undefined ? {} : { raise: approach }),
          // The saved hold lasted all the pumps.
          ...(hold === undefined ? {} : { down: hold / pumps / 2, up: hold / pumps / 2 }),
          ...(withdraw === undefined ? {} : { withdraw }),
        },
        players: { one: fist, other: fist },
      },
    };
  }

  /** What an address could change in an earlier gesture. */
  interface ISavedGesture {
    readonly hand?: AutoMovieHumanSide;
    readonly count?: number;
    readonly hold?: number;
    readonly depth?: number;
  }

  /** The seconds an earlier round of rock, paper, scissors carries. */
  interface ISavedRound {
    readonly approach?: number;
    readonly hold?: number;
    readonly withdraw?: number;
  }

  type Resolve = (saved: ISavedGesture) => MotionInventory.IActionEntry;

  /** What the instants of an earlier gesture are called now. */
  type Instants = Readonly<Record<string, string>>;

  /** Every earlier gesture that repeats between its stroke and the stroke's end. */
  const REPEATED: Instants = { prepare: "start", strokeStart: "stroke", retract: "strokeLeave" };

  /** The earlier gestures reached at their stroke and held, whose stroke ended where it began. */
  const HELD: ReadonlySet<string> = new Set([
    "gestureBow", "gesturePalmsUp", "gestureStopPalm", "crossedFingers", "dontKnow", "okSign",
    "palmsTogether", "thumbsDown", "thumbsUp", "victorySign",
  ]);

  /** The earlier gestures whose instants kept their names. */
  const UNCHANGED: ReadonlySet<string> = new Set([
    "gestureNod", "gestureChinLift", "countOne", "countTwo", "countThree", "countFour", "countFive",
  ]);

  /** An earlier gesture, work or game in its present form, or null for a name that is no earlier one. */
  function present(name: string, params: object): SavedWorkMotions.IResolved | null {
    const renamed = RENAMED.get(name);
    if (renamed !== undefined) return { action: renamed(params) };
    const gesture: Resolve | undefined = GESTURES.get(name);
    if (gesture === undefined) return SavedWorkMotions.resolve(name, params);
    return { action: gesture(params as ISavedGesture), instants: instantsOf(name, params as ISavedGesture) };
  }

  /** The earlier names of motions whose inputs and instants stayed. */
  const RENAMED: ReadonlyMap<string, (saved: object) => MotionInventory.IActionEntry> = new Map([
    ["putDownPlaying", (saved: object): MotionInventory.IActionEntry => ({ name: "putDown", params: saved as Handling.IPutDown })],
    ["useToolPlaying", (saved: object): MotionInventory.IActionEntry => ({ name: "useTool", params: saved as Tool.ICycles })],
  ]);

  /** Give a record under a present name what its template did not ask for as it was saved. */
  function owed(
    table: ReadonlyMap<string, Complete>, { name, params }: { readonly name: string; readonly params: Record<string, unknown> },
  ): Record<string, unknown> {
    return table.get(name)?.(params) ?? params;
  }

  type Complete = (saved: Record<string, unknown>) => Record<string, unknown>;

  /** The value an input had before the author could state it. A stated one stays. */
  const stated = (input: string, value: unknown): Complete => (saved) =>
    saved[input] === undefined ? { ...saved, [input]: value } : saved;

  /** The bend of the knees where the depth of a crouch was saved in metres. */
  const bent = (input: string, metres: string): Complete => (saved) => {
    const crouch = saved[input] as Record<string, unknown> | undefined;
    const depth: unknown = crouch?.[metres];
    if (typeof depth !== "number") return saved;
    const { [metres]: _depth, ...rest } = crouch!;
    return { ...saved, [input]: { ...rest, kneeDegrees: kneeDegrees(depth) } };
  };

  /** Metres of a thigh and a shank of a grown person, half of them each. */
  const LEG = 0.85;

  /** The bend at which two equal segments of a leg are a depth shorter than straight. */
  function kneeDegrees(depth: number): number {
    return 2 * Math.acos(Math.max(0, 1 - depth / LEG)) * 180 / Math.PI;
  }

  const RIGHT_HAND: Complete = stated("side", "right");

  const OWED_ACTIONS: ReadonlyMap<string, Complete> = new Map([
    ["handOnHeart", RIGHT_HAND], ["blownKiss", RIGHT_HAND], ["blownKissSend", RIGHT_HAND], ["armWrestleRole", RIGHT_HAND],
    // The lids shut within the lead of the eyes.
    ["turnToSpeaker", (saved) => stated("shutSeconds", Math.min(0.1, Number(saved.leadSeconds) / 2))(saved)],
    ["twoPersonFurnitureMove", bent("squat", "metres")],
  ]);

  const OWED_MUTUALS: ReadonlyMap<string, Complete> = new Map([
    ["shoulderClasp", RIGHT_HAND], ["armWrestle", RIGHT_HAND], ["thumbWrestle", RIGHT_HAND],
    ["helpUp", bent("counter", "crouchMetres")],
    // One pump had one length, half of it each way.
    ["rockPaperScissors", (saved) => {
      const { pump, ...seconds } = saved.seconds as Record<string, number>;
      return pump === undefined ? saved : { ...saved, seconds: { ...seconds, down: pump / 2, up: pump / 2 } };
    }],
  ]);

  /** The present names of an earlier gesture's instants, by the inputs saved with it. */
  function instantsOf(name: string, params: ISavedGesture): Instants {
    if (UNCHANGED.has(name)) return {};
    if (name === "fingerSnap")
      return { prepare: "start", strokeStart: "snap1", strokeEnd: "snap1", retract: "snap1Leave" };
    if (name === "gestureCheer") {
      const { count = SCENE_GESTURES.cheer.count } = params;
      return { prepare: "start", strokeStart: "raised", strokeEnd: `pump${count}`, retract: "cheered" };
    }
    return HELD.has(name) ? { ...REPEATED, strokeEnd: "stroke" } : REPEATED;
  }

  /** Name the instants of renamed gestures anew wherever a record waits for an anchor's instant. */
  function cues(value: unknown, instants: ReadonlyMap<string, Instants>): unknown {
    if (Array.isArray(value)) return value.map((item: unknown): unknown => cues(item, instants));
    if (typeof value !== "object" || value === null) return value;
    const row: Record<string, unknown> = Object.fromEntries(
      Object.entries(value).map(([key, item]): [string, unknown] => [key, cues(item, instants)]),
    );
    const { of, event } = row;
    if (typeof of !== "string" || typeof event !== "string") return row;
    return { ...row, event: instants.get(of)?.[event] ?? event };
  }

  const GESTURES: ReadonlyMap<string, Resolve> = new Map<string, Resolve>([
    ["gestureWave", (saved) => ({
      name: "wave",
      params: { ...SCENE_GESTURES.wave, sides: [hand(saved)], repeat: repeat(SCENE_GESTURES.wave, saved), ...held(saved) },
    })],
    ["gestureBeckon", (saved) => ({
      name: "beckon",
      params: { ...SCENE_GESTURES.beckon, side: hand(saved), repeat: repeat(SCENE_GESTURES.beckon, saved), ...held(saved) },
    })],
    ["gestureBow", (saved) => ({
      name: "bow",
      params: { ...SCENE_GESTURES.bow, ...(saved.depth === undefined ? {} : { degrees: saved.depth }), ...held(saved) },
    })],
    ["gestureStopPalm", (saved) => ({
      name: "stopPalm", params: { ...SCENE_GESTURES.stopPalm, side: hand(saved), ...held(saved) },
    })],
    ["gestureNod", (saved) => ({
      name: "nod", params: { ...SCENE_GESTURES.nod, ...counted(saved), ...held(saved) },
    })],
    ["gestureChinLift", (saved) => ({
      name: "chinLift", params: { ...SCENE_GESTURES.chinLift, ...held(saved) },
    })],
    ["gestureClap", (saved) => ({
      name: "clap",
      params: { ...SCENE_GESTURES.clap, repeat: repeat(SCENE_GESTURES.clap, saved), ...held(saved) },
    })],
    ["gestureRubHands", (saved) => ({
      name: "rubHands",
      params: { ...SCENE_GESTURES.rubHands, repeat: repeat(SCENE_GESTURES.rubHands, saved), ...held(saved) },
    })],
    ["gestureCheer", (saved) => ({
      name: "cheer", params: { ...SCENE_GESTURES.cheer, ...counted(saved), ...held(saved) },
    })],
    ["gesturePalmsUp", (saved) => ({
      name: "palmsUp", params: { ...SCENE_GESTURES.palmsUp, ...held(saved) },
    })],
    ["dontKnow", (saved) => ({
      name: "shrug", params: { ...SCENE_GESTURES.shrug, ...held(saved) },
    })],
    ["palmsTogether", (saved) => ({
      name: "prayer", params: { ...SCENE_GESTURES.prayer, ...held(saved) },
    })],
    ["shakeFist", (saved) => ({
      name: "fistPump",
      params: {
        ...SCENE_GESTURES.shakenFist, side: hand(saved), repeat: repeat(SCENE_GESTURES.shakenFist, saved), ...held(saved),
      },
    })],
    ["thumbsUp", (saved) => ({
      name: "gestureThumbsUp", params: { ...SCENE_GESTURES.sign, sides: [hand(saved)], ...held(saved) },
    })],
    ["thumbsDown", (saved) => ({
      name: "gestureThumbsDown", params: { ...SCENE_GESTURES.sign, sides: [hand(saved)], ...held(saved) },
    })],
    ["okSign", (saved) => ({
      name: "gestureOkSign", params: { ...SCENE_GESTURES.sign, sides: [hand(saved)], ...held(saved) },
    })],
    ["victorySign", (saved) => ({
      name: "gestureVictorySign", params: { ...SCENE_GESTURES.victorySign, sides: [hand(saved)], ...held(saved) },
    })],
    ["crossedFingers", (saved) => ({
      name: "crossFingers", params: { ...SCENE_GESTURES.crossFingers, sides: [hand(saved)], ...held(saved) },
    })],
    ["fingerSnap", (saved) => ({
      name: "snapFingers", params: { ...SCENE_GESTURES.snapFingers, side: hand(saved), ...held(saved) },
    })],
    ["airQuotes", (saved) => ({
      name: "gestureAirQuotes",
      params: { ...SCENE_GESTURES.airQuotes, repeat: repeat(SCENE_GESTURES.airQuotes, saved), ...held(saved) },
    })],
    ["countOne", number("count1")],
    ["countTwo", number("count2")],
    ["countThree", number("count3")],
    ["countFour", number("count4")],
    ["countFive", number("count5")],
  ]);

  /**
   * One number shown at once. `enumerate` counts up to a number instead, so the
   * raised hand of `gesture` takes the shape, at the place it had.
   */
  function number(shape: Extract<IAutoMovieMotionHumanHandShape.Emblem, `count${number}`>): Resolve {
    return (saved) => {
      const side = hand(saved);
      return {
        name: "gesture",
        params: { ...SCENE_GESTURES.stopPalm, kind: "stopPalm", side, shape, at: NUMBER_PLACES[side], ...held(saved) },
      };
    };
  }

  /** Ahead of the shoulder of each hand. */
  const NUMBER_PLACES = {
    left: numberPlace(0.9),
    right: numberPlace(-0.9),
  } as const satisfies Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>;

  function numberPlace(aside: number): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: { type: "link", link: "chest" },
      axes: "heading",
      x: { shares: { shoulderHalfWidth: aside } },
      y: { metres: 0.08 },
      z: { shares: { forearm: 1.15 } },
    };
  }

  function hand(saved: ISavedGesture): AutoMovieHumanSide {
    return saved.hand ?? "right";
  }

  function held({ hold }: ISavedGesture): { hold?: number } {
    return hold === undefined ? {} : { hold };
  }

  function counted({ count }: ISavedGesture): { count?: number } {
    return count === undefined ? {} : { count };
  }

  function repeat(
    gesture: { readonly repeat: { readonly count: number; readonly cycle: number } },
    saved: ISavedGesture,
  ): { count: number; cycle: number } {
    return { ...gesture.repeat, ...counted(saved) };
  }
}
