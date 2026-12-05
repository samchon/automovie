import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_DIGITS } from "./HUMAN_POSTURE_DIGITS";
import { readHumanDigitBones } from "./readHumanDigitBones";

/**
 * Select independent world digit goals that can change requested bone frames.
 * Attached, contact or unsupported goals keep the complete original request;
 * an attached goal can depend on another fitted digit and keeps the order.
 * The body is the unchanged canonical producer's rig/surface snapshot.
 */
export function prepareSelectHumanDigitGoals(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (digits: Digits) => Digits {
  const choices: IChoice[] | undefined = prepareChoices(body, requested);
  if (choices === undefined) return (digits: Digits): Digits => digits;
  return (digits: Digits): Digits => {
    try {
      const selected: Digits = {};
      let omitted: boolean = false;
      for (const { digit, pad, tip, moves } of choices) {
        const goal: IAutoMovieHumanDigitGoal | undefined = digits[digit];
        if (goal === undefined) continue;
        if (
          goal.on !== undefined ||
          goal.contact !== undefined ||
          (goal.normal !== undefined &&
            Math.hypot(goal.normal.x, goal.normal.y, goal.normal.z) === 0) ||
          !(goal.surface === "tip" ? tip : pad)
        )
          return digits;
        if (moves) selected[digit] = goal;
        else omitted = true;
      }
      return omitted ? selected : digits;
    } catch {
      return digits;
    }
  };
}

/**
 * Each digit's supported surfaces and whether a requested bone stands on it;
 * undefined when the requested bones cannot be read. A digit that cannot be
 * read supports no surface.
 */
function prepareChoices(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): IChoice[] | undefined {
  try {
    const reachable: readonly AutoMovieHumanoidBone[] =
      body.topology.reachableBones;
    // The requested bones and every ancestor of one.
    const parents: (AutoMovieHumanoidBone | null | undefined)[] = [];
    for (const { bone, parent } of body.skeleton.bones)
      parents[AutoMovieEngineBoneIndex[bone]] = parent;
    const ancestors: boolean[] = [];
    for (const bone of requested) {
      let current: AutoMovieHumanoidBone | null | undefined = bone;
      while (current !== null && current !== undefined) {
        const index: number = AutoMovieEngineBoneIndex[current];
        if (ancestors[index] === true) break;
        ancestors[index] = true;
        current = parents[index];
      }
    }
    return HUMAN_POSTURE_DIGITS.map((digit): IChoice => {
      try {
        return choose(digit);
      } catch {
        return { digit, pad: false, tip: false, moves: false };
      }
    });
    function choose(digit: keyof Digits): IChoice {
      const side: AutoMovieHumanSide = digit.startsWith("left")
        ? "left"
        : "right";
      const name: string = digit.slice(side.length);
      const chain: readonly AutoMovieHumanoidBone[] = readHumanDigitBones(
        side,
        name,
      );
      const whole: boolean = chain.every((bone): boolean =>
        reachable.includes(bone),
      );

      // The same closed digit/surface/side product the digit fit
      // (`fitHumanDigits`) uses names its canonical region.
      function supported(surface: "Tip" | "Pad"): boolean {
        if (!whole) return false;
        try {
          const key: AutoMovieHumanoidRegion =
            `${name.toLowerCase()}${surface}${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion;
          const region: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
            body.surfaces.regions[key];
          return region !== undefined && reachable.includes(region.bone);
        } catch {
          return false;
        }
      }
      return {
        digit,
        pad: supported("Pad"),
        tip: supported("Tip"),
        moves: chain.some(
          (bone): boolean => ancestors[AutoMovieEngineBoneIndex[bone]] === true,
        ),
      };
    }
  } catch {
    return undefined;
  }
}

type Digits = NonNullable<IAutoMovieMotionHumanPosture["digits"]>;

/**
 * A digit's supported surfaces and whether a requested bone stands on it.
 */
interface IChoice {
  digit: keyof Digits;
  pad: boolean;
  tip: boolean;
  moves: boolean;
}
