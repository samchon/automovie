import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLegPhrase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { humanLegPhraseBearing } from "./humanLegPhraseBearing";
import { placeHumanLeg } from "../limb-chain-placement/placeHumanLeg";
import { prepareHumanLegPhraseBetween } from "./prepareHumanLegPhraseBetween";
import { prepareMotionClockThrough } from "../authored-motion-timing/prepareMotionClockThrough";

/**
 * A swing: the foot is drawn to a chamber by `ready`, extends from
 * `strokeStart` and passes its target at `stroke` at speed. With a follow
 * phase it travels on past the target and slows to rest at `strokeEnd` (a
 * kick in the air); with none it is arrested at the target (a kick met by a
 * body). It stays until `relax` and stands on its stance again at `end`.
 * Parameter props: The phrase, the chamber, the target and the weapons the swing
 * carries.
 * Returns: The primitive, with a contact window from `stroke` to `relax` when
 * the phrase states a contact; the foot is planted only at the two ends.
 */
export function humanLegPhraseSwing(
  props: IAutoMovieMotionHumanLegPhrase.ISwingProps,
): IAutoMovieMotionHumanPrimitive {
  const { clock } = props;
  const heel: (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3 =
    prepareHumanFootPoint(props.body, props.side, "heel")();
  const ball: (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3 =
    prepareHumanFootPoint(props.body, props.side, "ball")();
  const toe: (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3 =
    prepareHumanFootPoint(props.body, props.side, "toe")();
  const lowest: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number =
    prepareLowest(heel, ball, toe);
  const through: (t: number) => number = prepareMotionClockThrough(clock, [
    "strokeStart",
    "stroke",
    "strokeEnd",
  ]);
  const envelope: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const extended: ReturnType<typeof prepareExtended> = prepareExtended(props);
  const cleared: ReturnType<typeof prepareCleared> = prepareCleared(
    props.stance,
    lowest,
  );
  const end: number = clock.end;
  return {
    ...placeHumanLeg({
      body: props.body,
      side: props.side,
      start: 0,
      end,
      placement: (posture: IAutoMovieMotionHumanPosture, t: number) => {
        if (t <= 0 || t >= end) return props.stance;
        const chamber: IAutoMovieMotionHumanFoot.IPlacement = props.chamber(
          posture,
          t,
        );
        const p: number = through(t);
        const weight: number = envelope(t);
        return cleared(
          p <= 0
            ? chamber
            : prepareHumanLegPhraseBetween(
                chamber,
                extended(chamber, props.target(posture, t)),
              )(p),
          weight,
        );
      },
      // The foot stands on its stance outside the swing.
      planted: (t: number): boolean => t <= 0 || t >= end,
    }),
    contacts: humanLegPhraseBearing(props, "stroke", "relax"),
    ...(props.weapons === undefined ? {} : { weapons: props.weapons }),
  };
}

/**
 * A placement scaled about another by the phrase's extent; unchanged when the
 * phrase states a contact, since a manner never moves a goal on a solid
 * place.
 */
function prepareExtended(
  props: Pick<IAutoMovieMotionHumanLegPhrase.IPhrase, "contact" | "manner">,
): (
  about: IAutoMovieMotionHumanFoot.IPlacement,
  target: IAutoMovieMotionHumanFoot.IPlacement,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const extent: number = props.manner?.extent ?? 1;
  return props.contact !== undefined || extent === 1
    ? (
        _about: IAutoMovieMotionHumanFoot.IPlacement,
        target: IAutoMovieMotionHumanFoot.IPlacement,
      ): IAutoMovieMotionHumanFoot.IPlacement => target
    : (
        about: IAutoMovieMotionHumanFoot.IPlacement,
        target: IAutoMovieMotionHumanFoot.IPlacement,
      ): IAutoMovieMotionHumanFoot.IPlacement =>
        prepareHumanLegPhraseBetween(about, target)(extent);
}

/**
 * The lowest sole point's height of a placement.
 */
function prepareLowest(
  heel: (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3,
  ball: (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3,
  toe: (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
    Math.min(heel(foot).y, ball(foot).y, toe(foot).y);
}

/**
 * The lowest sole point's least height over the floor in mid-swing, metres:
 * the minimum toe clearance of normal gait, 12.9 mm (Winter 1992, Can J Sport
 * Sci 17(1):1-6).
 */
const TOE_CLEARANCE: number = 0.0129;

/**
 * The share of the stance blend, by the clock's minimum-jerk envelope, under
 * which a foot moves only vertically: the last third of its transit, terminal
 * swing in Perry and Burnfield's phases (Gait Analysis, 2nd ed.), in which
 * the foot is already over its landing place and comes down onto it. On
 * leaving, the same third lifts it before it travels.
 */
const TERMINAL: number =
  AutoMovieEngineMotionSampling.prepareMinimumJerk().share(1 / 3);

/**
 * A foot in transit between its stance and a moving placement at a weight of
 * the stance blend: it lifts off before it travels and is over its landing
 * place before it sets down (`TERMINAL`), its sole clears the floor its
 * stance stands on by the minimum toe clearance in between, and no point of
 * its sole ever lies under that floor. At weight 0 it stands on its stance; at
 * weight 1 it is the moving placement itself, so a target on the floor or on a
 * ball is reached exactly.
 */
function prepareCleared(
  stance: IAutoMovieMotionHumanFoot.IPlacement,
  lowest: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number,
): (
  moving: IAutoMovieMotionHumanFoot.IPlacement,
  weight: number,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const ground: number = lowest(stance);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    moving: IAutoMovieMotionHumanFoot.IPlacement,
    weight: number,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    const lifted: number = Math.min(1, Math.max(0, weight));
    const across: number = share(
      Math.min(1, Math.max(0, (lifted - TERMINAL) / (1 - TERMINAL))),
    );
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: {
        x: stance.ankle.x + (moving.ankle.x - stance.ankle.x) * across,
        y: stance.ankle.y + (moving.ankle.y - stance.ankle.y) * weight,
        z: stance.ankle.z + (moving.ankle.z - stance.ankle.z) * across,
      },
      rotation: AutoMovieEngineQuaternion.prepareSlerp(
        stance.rotation,
        moving.rotation,
      )(lifted),
    };
    const clearance: number =
      TOE_CLEARANCE * Math.min(1, lifted / TERMINAL, (1 - lifted) / TERMINAL);
    const under: number = ground + clearance - lowest(placement);
    return under <= 0
      ? placement
      : {
          ankle: { ...placement.ankle, y: placement.ankle.y + under },
          rotation: placement.rotation,
        };
  };
}
