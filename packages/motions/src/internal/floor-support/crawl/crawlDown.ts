import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanArmAnglesAngles,
} from "../../arm-placement/prepareHumanArmAnglesAngles";
import {
  HUMAN_BALANCE_TOLERANCE,
} from "../../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import {
  prepareHumanBalanceCentre,
} from "../../balance-reading/prepareHumanBalanceCentre";
import {
  prepareHumanBalanceShift,
} from "../../balance-reading/prepareHumanBalanceShift";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import {
  prepareHumanFootPivotPlacement,
} from "../../foot-support/prepareHumanFootPivotPlacement";
import {
  prepareHumanFootOffset,
} from "../../jump/prepareHumanFootOffset";
import {
  prepareHumanShapeBlend,
} from "../../pose-shape-blend/prepareHumanShapeBlend";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import type { IKneelFootKey } from "../kneeling/IKneelFootKey";
import { KNEEL_SIT_FLEXION } from "../kneeling/KNEEL_SIT_FLEXION";
import { CRAWL_MAX_TRUNK_PITCH } from "./CRAWL_MAX_TRUNK_PITCH";
import type { ICrawlDescentInput } from "./ICrawlDescentInput";
import type { ICrawlDownProps } from "./ICrawlDownProps";
import type { IStatesBack } from "./crawl-down/IStatesBack";
import { prepareHipsOf } from "./crawl-down/prepareHipsOf";
import { crawlDownTiming } from "./crawlDownTiming";
import { humanFrameForward } from "./humanFrameForward";
import { prepareCrawlArmPosture } from "./prepareCrawlArmPosture";
import { prepareCrawlDownResolution } from "./prepareCrawlDownResolution";
import { prepareCrawlFlatHands } from "./prepareCrawlFlatHands";
import { prepareCrawlFootRoll } from "./prepareCrawlFootRoll";
import { prepareCrawlRootForHips } from "./prepareCrawlRootForHips";

/**
 * Build the way down.
 * Parameter props: What it is built from.
 * Returns: The way down.
 */
export function crawlDown(props: ICrawlDownProps): ICrawlDescentInput {
  const body: IAutoMovieMotionHumanBody = props.body;
  const m = body.measure;
  const sides = ["left", "right"] as const;
  const S: IAutoMovieMotionHumanPosture = props.standing;
  const crawling: IAutoMovieMotionHumanPosture = props.kneeling(S, 0, 1);
  // Each tucked foot where the way down ends, carried with its knee.
  const tucked: Record<AutoMovieHumanSide, IKneelFootKey> = {
    left: placed("left"),
    right: placed("right"),
  };
  function placed(side: AutoMovieHumanSide): IKneelFootKey {
    return {
      ...props.tucks[side].foot,
      at: AutoMovieEngineVector3.add(
        crawling.limbs[`${side}Leg`]!.bend,
        props.tucks[side].offset,
      ),
    };
  }
  const leftAngles = prepareHumanArmAnglesAngles("left");
  const rightAngles = prepareHumanArmAnglesAngles("right");
  const holding: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanArmAngles.IAngles
  > = {
    left: leftAngles(props.entry),
    right: rightAngles(props.entry),
  };
  function middle(pair: Record<AutoMovieHumanSide, IAutoMovieVector3>) {
    return AutoMovieEngineVector3.prepareLerp(pair.left, pair.right)(0.5);
  }
  const hipsOf: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
    prepareHipsOf(body);
  // The hips' middle of the standing posture, the same at every moment.
  const standingHips: IAutoMovieVector3 = hipsOf(S);
  const rootFor: ReturnType<typeof prepareCrawlRootForHips> =
    prepareCrawlRootForHips(body);
  const flatHands: ReturnType<typeof prepareCrawlFlatHands> =
    prepareCrawlFlatHands();

  // Each standing foot rolled onto its toes (`crawlFeet.prepareRoll`), what
  // the roll leaves short of the tucked foot taken up on the way.
  function prepareRoll(
    side: AutoMovieHumanSide,
  ): ReturnType<typeof prepareCrawlFootRoll> {
    const goal: IAutoMovieHumanLimbGoal = S.limbs[`${side}Leg`]!;
    return prepareCrawlFootRoll(
      body,
      side,
      {
        ankle: goal.point,
        rotation: goal.rotation ?? humanFrameTurn(S.yaw),
      },
      tucked[side].heading,
      -tucked[side].pitch,
    );
  }
  const rollers: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareCrawlFootRoll>
  > = { left: prepareRoll("left"), right: prepareRoll("right") };
  function short(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      tucked[side].at,
      rollers[side](1).mtp,
    );
  }
  const shorts = { left: short("left"), right: short("right") };
  // Each foot's contact on its toes' joint, the same at every moment.
  const contacts: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: prepareHumanFootOffset(body, "left", "mtp")(),
    right: prepareHumanFootOffset(body, "right", "mtp")(),
  };

  // The arms held at their entry angles.
  const armed: ReturnType<typeof prepareCrawlArmPosture> =
    prepareCrawlArmPosture(body, holding, holding);

  /**
   * Both palm goals are overwritten here; keep their original flat fingers.
   */
  function heldKneeling(
    base: IAutoMovieMotionHumanPosture,
    back: number,
    lean: number,
  ): IAutoMovieMotionHumanPosture {
    return flatHands(props.kneeling(base, back, lean, false));
  }

  // The way down's states, solved once.
  interface IStates {
    back: IStatesBack;
    lean: number;
    angles: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>;
    ends: number[];
    sitting: IAutoMovieMotionHumanPosture;
    /**
     * The feet-supported sitting key, solved as the way down is built when the
     * hips own a balance window; none otherwise.
     */
    satBalance: number | undefined;
    /**
     * The hips and lean when the hands first reach their fixed places, solved
     * with `satBalance`; none otherwise.
     */
    handBalance: IHandKey | undefined;
  }
  interface IHandKey {
    back: number;
    lean: number;
  }
  function solve(base: IAutoMovieMotionHumanPosture): IStates {
    const read: ReturnType<typeof prepareCrawlDownResolution> =
      prepareCrawlDownResolution(body);
    function at(
      back: number,
      lean: number,
      palms?: boolean,
    ): IAutoMovieMotionHumanPosture {
      return props.kneeling(base, back, lean, palms);
    }
    function pair(
      crawlDown: (side: AutoMovieHumanSide) => IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return middle({ left: crawlDown("left"), right: crawlDown("right") });
    }

    // The knee's sitting flexion bounds how far back the hips sit.
    const knee: IAutoMovieVector3 = pair(
      (side) => crawling.limbs[`${side}Leg`]!.bend,
    );
    const ankle: IAutoMovieVector3 = pair(
      (side) =>
        prepareHumanFootPivotPlacement(body, side, { type: "socket", socket: "mtp" })(
          tucked[side].at,
          tucked[side].heading,
          tucked[side].pitch,
        ).ankle,
    );
    function flexion(back: number): number {
      return (
        180 -
        (Math.acos(
          Math.min(
            1,
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.normalize(
                AutoMovieEngineVector3.subtract(
                  hipsOf(at(back, 0, false)),
                  knee,
                ),
              ),
              shank,
            ),
          ),
        ) *
          180) /
          Math.PI
      );
    }
    const shank: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(ankle, knee),
    );
    const deepest: number = AutoMovieEngineMath.bracketedBisection(
      (back: number): boolean => flexion(back) < KNEEL_SIT_FLEXION,
      0,
      m.thigh,
      HUMAN_BALANCE_TOLERANCE,
      "lower",
    );

    // Leaning to the hands: the shoulders as far from the wrists as on
    // the hands, the lean solved to the pitch that moves the shoulders by
    // the balance search's resolution.
    const wrist: IAutoMovieVector3 = pair(
      (side) => crawling.limbs[`${side}Arm`]!.point,
    );
    function shoulders(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieVector3 {
      return read.shoulders({ ...posture, limbs: {} });
    }
    const shoulder: IAutoMovieVector3 = shoulders(crawling);
    const reach: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(shoulder, wrist),
    );
    const trunk: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(shoulder, hipsOf(crawling)),
    );
    function leanAt(back: number): number {
      function short(degrees: number): number {
        return (
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              shoulders(at(back, degrees / props.pitch, false)),
              wrist,
            ),
          ) - reach
        );
      }
      const fHi0: number = short(CRAWL_MAX_TRUNK_PITCH);
      if (fHi0 > 0) return CRAWL_MAX_TRUNK_PITCH / props.pitch;
      const fLo0: number = short(0);
      if (fLo0 <= 0) return 0;
      const tolDeg: number = ((HUMAN_BALANCE_TOLERANCE / trunk) * 180) / Math.PI;
      let lo: number = 0;
      let hi: number = CRAWL_MAX_TRUNK_PITCH;
      let fLo: number = fLo0;
      let fHi: number = fHi0;
      for (let iter: number = 0; iter < 12 && hi - lo > tolDeg; ++iter) {
        const denom: number = fLo - fHi;
        const secant: number =
          denom > 1e-9 ? lo + ((hi - lo) * fLo) / denom : 0.5 * (lo + hi);
        const margin: number = (hi - lo) * 0.1;
        const mid: number =
          secant > lo + margin && secant < hi - margin
            ? secant
            : 0.5 * (lo + hi);
        const fMid: number = short(mid);
        if (Math.abs(fMid) <= HUMAN_BALANCE_TOLERANCE) return mid / props.pitch;
        if (fMid > 0) {
          lo = mid;
          fLo = fMid;
        } else {
          hi = mid;
          fHi = fMid;
        }
      }
      return (0.5 * (lo + hi)) / props.pitch;
    }

    // The hips sit back no further than the legs still bring each knee
    // onto its place within the foot's bearing height, at the lean the
    // trunk has there. For symmetric crawl tucks, checking one leg suffices
    // (halving leg IK solves).
    const symmetricLegs: boolean =
      Math.abs(tucked.left.at.y - tucked.right.at.y) < 1e-6 &&
      Math.abs(tucked.left.at.z - tucked.right.at.z) < 1e-6 &&
      Math.abs(crawling.limbs.leftLeg!.bend.y - crawling.limbs.rightLeg!.bend.y) < 1e-6;
    const checkSides: readonly AutoMovieHumanSide[] = symmetricLegs
      ? ["left"]
      : sides;
    function furthest(
      lean: (back: number) => number,
      upper: number = deepest,
    ): number {
      function lands(back: number): boolean {
        const raw: IAutoMovieMotionHumanPosture = at(back, lean(back), false);
        const posture: IAutoMovieMotionHumanPosture = symmetricLegs
          ? {
              ...raw,
              limbs: raw.limbs.leftLeg === undefined
                ? {}
                : { leftLeg: raw.limbs.leftLeg },
            }
          : raw;
        const bones: ReturnType<typeof read.knees> = read.knees(posture);
        return checkSides.every(
          (side): boolean =>
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(
                bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!
                  .worldPosition,
                posture.limbs[`${side}Leg`]!.bend,
              ),
            ) <= HUMAN_FOOT_BEARING,
        );
      }
      if (lands(upper)) return upper;
      return AutoMovieEngineMath.bracketedBisection(
        lands,
        0,
        upper,
        HUMAN_BALANCE_TOLERANCE * 2,
        "lower",
      );
    }

    // The hips sit back as far as the knees can still reach the floor.
    const satBack: number = furthest((): number => 0);
    const leantBack: number = furthest(leanAt, satBack);
    const lean: number = leanAt(leantBack);
    const leant: IAutoMovieMotionHumanPosture = at(leantBack, lean);
    const solved: ReturnType<typeof read.pose> = read.pose(leant);

    // The balanced keys, which only a balance window of the hips reads: the
    // sitting key no further back than keeps the centre over the feet, and
    // the hips where the centre stays behind the knees (or the tucked toes)
    // as the hands land.
    const sat: number | undefined = props.balanced
      ? Math.min(
          satBack,
          prepareHumanBalanceShift(body)(
            (back: number): IAutoMovieMotionHumanPosture =>
              armed(heldKneeling(base, back, 0), 0),
            satBack / m.hipHeight,
          ),
        )
      : undefined;
    const hand: IHandKey | undefined = props.balanced
      ? ((): IHandKey => {
          const support: IAutoMovieVector3 = props.hover
            ? pair((side) => tucked[side].at)
            : knee;
          const forward: IAutoMovieVector3 = humanFrameForward(S.yaw);
          const centre: ReturnType<typeof prepareHumanBalanceCentre> =
            prepareHumanBalanceCentre(body);
          function error(back: number): number {
            return AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(
                centre(at(back, leanAt(back))),
                support,
              ),
              forward,
            );
          }
          const back: number =
            error(0) <= 0
              ? 0
              : error(leantBack) > 0
                ? leantBack
                : AutoMovieEngineMath.bracketedRoot(
                    error,
                    0,
                    leantBack,
                    HUMAN_BALANCE_TOLERANCE,
                  );
          return { back, lean: leanAt(back) };
        })()
      : undefined;

    // The time shared by how far the limbs' joints travel.
    const stood: IAutoMovieMotionHumanPosture = armed(S, 0);
    const sitting: IAutoMovieMotionHumanPosture = heldKneeling(
      base,
      satBack,
      0,
    );
    const symmetricArms: boolean =
      symmetricLegs &&
      Math.abs(crawling.limbs.leftArm!.point.y - crawling.limbs.rightArm!.point.y) < 1e-6 &&
      Math.abs(crawling.limbs.leftArm!.point.z - crawling.limbs.rightArm!.point.z) < 1e-6 &&
      Math.abs(holding.left.upper[0] - holding.right.upper[0]) < 1e-6 &&
      Math.abs(holding.left.upper[1] - holding.right.upper[1]) < 1e-6 &&
      Math.abs(holding.left.lower[0] - holding.right.lower[0]) < 1e-6;
    const ends: number[] = crawlDownTiming(
      body,
      [stood, armed(sitting, 0), leant, crawling],
      props.sit,
      [undefined, undefined, solved, undefined],
      symmetricArms,
    );
    return {
      satBalance: sat,
      handBalance: hand,
      back: { sat: satBack, leant: leantBack },
      lean,
      angles: {
        left: leftAngles(solved),
        right: rightAngles(solved),
      },
      ends,
      sitting,
    };
  }

  // The stance solved once over the standing base. The balance weight can
  // slide the sitting root back while the trunk stays upright and the knees
  // stay planted, so the joint and bend endpoints hold for both.
  const s: IStates = solve(S);
  const jointsAt = prepareHumanShapeBlend(S.joints, s.sitting.joints);
  const hipsAt = AutoMovieEngineVector3.prepareLerp(
    standingHips,
    hipsOf(s.sitting),
  );
  const leftBend = AutoMovieEngineVector3.prepareLerp(
    S.limbs.leftLeg!.bend,
    s.sitting.limbs.leftLeg!.bend,
  );
  const rightBend = AutoMovieEngineVector3.prepareLerp(
    S.limbs.rightLeg!.bend,
    s.sitting.limbs.rightLeg!.bend,
  );
  const bends = { left: leftBend, right: rightBend };

  // From standing each foot rolls toward the tucked foot as the hips and
  // joints blend onto the knees.
  function fromStanding(
    base: IAutoMovieMotionHumanPosture,
    back: number,
    u: number,
  ): IAutoMovieMotionHumanPosture {
    const fixed: boolean = back === s.back.sat;
    const to: IAutoMovieMotionHumanPosture = fixed
      ? s.sitting
      : heldKneeling(base, back, 0);
    function lerp(a: number, b: number): number {
      return a + (b - a) * u;
    }
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...base.joints,
      ...jointsAt(u),
    };
    const tilted: IAutoMovieMotionHumanPosture = {
      ...to,
      pitch: lerp(S.pitch, to.pitch),
      roll: lerp(S.roll, to.roll),
      yaw: S.yaw,
      joints,
      limbs: {},
    };
    const out: IAutoMovieMotionHumanPosture = {
      ...tilted,
      root: rootFor(
        tilted,
        fixed
          ? hipsAt(u)
          : AutoMovieEngineVector3.prepareLerp(standingHips, hipsOf(to))(u),
      ),
    };
    for (const side of sides) {
      const r = rollers[side](u);
      out.limbs[`${side}Leg`] = {
        point: AutoMovieEngineVector3.add(
          r.placement.ankle,
          AutoMovieEngineVector3.scale(shorts[side], u),
        ),
        rotation: r.placement.rotation,
        contact: { ...contacts[side] },
        bend: bends[side](u),
      };
      out.joints[`${side}Toes`] = [r.toes, 0, 0];
    }
    return out;
  }

  const carriedArms: ReturnType<typeof prepareCrawlArmPosture> =
    prepareCrawlArmPosture(body, holding, s.angles);
  const { share: ease } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const landing: number = s.ends[s.ends.length - 2]!;
  // The first stretch that has not ended by a time.
  const stretchAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      s.ends.length,
      (index: number): number => s.ends[index]!,
    );
  function write(
    base: IAutoMovieMotionHumanPosture,
    t: number,
    weight: number = 0,
  ): IAutoMovieMotionHumanPosture {
    const k: number = Math.max(1, stretchAt(t));
    if (t >= s.ends[s.ends.length - 1]!) return props.kneeling(base, 0, 1);
    const u: number = ease(
      (t - s.ends[k - 1]!) / (s.ends[k]! - s.ends[k - 1]!),
    );
    function lerp(a: number, b: number): number {
      return a + (b - a) * u;
    }
    const sat: number =
      k > 2 ||
      weight === 0 ||
      (k === 1 && u === 0) ||
      s.satBalance === undefined
        ? s.back.sat
        : s.back.sat + weight * (s.satBalance - s.back.sat);
    const hand: IHandKey | undefined =
      k === 1 || weight === 0 || (k === 2 && u === 0)
        ? undefined
        : s.handBalance;
    const back: number =
      hand === undefined
        ? s.back.leant
        : s.back.leant + weight * (hand.back - s.back.leant);
    const lean: number =
      hand === undefined ? s.lean : s.lean + weight * (hand.lean - s.lean);
    // Onto the hands: the hips forward over the knees.
    if (k === s.ends.length - 1)
      return props.kneeling(base, lerp(back, 0), lerp(lean, 1));
    // Until the hands land the arms are carried from their held angles to
    // the palms, over the whole way to them; the body sits onto the knees
    // from standing, then leans from them.
    const reach: number = ease(t / landing);
    if (k === 1)
      return carriedArms(
        fromStanding(base, sat, u),
        reach,
      );
    return carriedArms(
      heldKneeling(base, lerp(sat, back), lerp(0, lean)),
      reach,
    );
  }
  return {
    write,
    kneesTime: s.ends[1]!,
    handsTime: landing,
    end: s.ends[s.ends.length - 1]!,
  };
}
