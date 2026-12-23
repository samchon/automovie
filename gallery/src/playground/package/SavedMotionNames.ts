import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";
import { AutoMovieMotionHumanSocial } from "@automovie/motions";

import type { MotionInventory } from "../../motions/package/MotionInventory";
import { SCENE_GESTURES } from "../../scenes/data/SCENE_GESTURES";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/**
 * Motions of saved compositions under names or inputs the inventory no longer has.
 *
 * An address outlives a renamed motion. Each earlier name leads to the one public
 * template that plays the same gesture, with the hand, count, hold and depth the
 * address carries. The earlier names are no inventory names: nothing new is
 * authored, listed or profiled under them.
 */
export namespace SavedMotionNames {
  /**
   * Resolve a saved action.
   *
   * @param action The action as the address carries it.
   * @returns The same action under its present name and inputs, or the action itself
   *   when its name was never replaced. Its anchor, cut, sync and overlays stay.
   */
  export function action(action: IPlaygroundComposition.IAction): IPlaygroundComposition.IAction {
    const present = GESTURES.get(action.name)?.(action.params as ISavedGesture);
    return present === undefined ? action : { ...action, name: present.name, params: { ...present.params } };
  }

  /**
   * Resolve a saved mutual action.
   *
   * An earlier round of rock, paper, scissors named no signs: both players shook the
   * right fist three times and never opened it. That is a tie of two rocks, and it
   * is played as one. The places of the fists are those of the present open round.
   *
   * @param mutual The mutual action as the address carries it.
   * @returns The same action with the inputs its template reads now, or the action
   *   itself when it already has them.
   */
  export function mutual(mutual: IPlaygroundComposition.IMutual): IPlaygroundComposition.IMutual {
    if (mutual.name !== "rockPaperScissors" || !("strokes" in mutual.params)) return mutual;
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
          ...(hold === undefined ? {} : { pump: hold / pumps }),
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
      name: "gestureAirQuotes", params: { ...SCENE_GESTURES.airQuotes, ...held(saved) },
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
