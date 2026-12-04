import { AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IWalkFootEnd } from "../../../walk-foot-contacts/IWalkFootEnd";
import type { IWalkReachGround } from "../../../../compose/locomotion/IWalkReachGround";
import { prepareWalkFootSwing } from "../../../walk-foot-contacts/prepareWalkFootSwing";
import { prepareWalkReachGround } from "../../../../compose/locomotion/prepareWalkReachGround";
import {
  prepareWalkReachHeldTilt,
} from "../../../../compose/locomotion/prepareWalkReachHeldTilt";
import { prepareWalkReachPelvis } from "../../../../compose/locomotion/prepareWalkReachPelvis";
import { walkReachPrepareSwing } from "../../../../compose/locomotion/walkReachPrepareSwing";
import { prepareHumanFramePoint } from "../../../../posture/internal/prepareHumanFramePoint";
import { readStrikingEntryFeet } from "../../../striking-target/readStrikingEntryFeet";
import type { IStaggerDorsalFoot } from "../IStaggerDorsalFoot";
import type { IStaggerDorsalPlant } from "../IStaggerDorsalPlant";
import type { IStaggerDorsalSwing } from "../IStaggerDorsalSwing";
import { prepareStaggerDorsal } from "../prepareStaggerDorsal";
import { STAGGER_FOOT_CLEARANCE } from "../stagger-bounds/STAGGER_FOOT_CLEARANCE";
import { STAGGER_FOOT_LIFT } from "../stagger-bounds/STAGGER_FOOT_LIFT";
import { readStaggerRise } from "../stagger-knots/readStaggerRise";
import { readStaggerStandingFeet } from "../readStaggerStandingFeet";
import { staggerLean } from "../staggerLean";
import type { IStaggerRecoveryStep } from "../stagger-recover/IStaggerRecoveryStep";
import type { IStaggerRecovery } from "../stagger-recover/IStaggerRecovery";
import type { IStaggerRecoveryFoot } from "../stagger-recover/IStaggerRecoveryFoot";
import { prepareStaggerRecoveryFoot } from "../stagger-recover/prepareStaggerRecoveryFoot";
import { staggerSwingBow } from "../staggerSwingBow";
import type { ISolveResult } from "./ISolveResult";
import type { ISolveTrunk } from "./ISolveTrunk";
import type { StaggerFeet } from "../StaggerFeet";

/**
 * Prepare one plan's feet on its body, entry posture and recovery.
 * Parameter body: The body.
 * Parameter entry: The context's entry.
 * Parameter recovery: The admitted recovery.
 * Parameter bend: The centre of mass's shift per sine of the trunk's pitch and
 * roll, metres.
 * Returns: The stage that takes the plan's level shift of the root, a world
 * metre reader by second since the push, level (none when absent), and
 * prepares every step's endpoints, swing and bow under it.
 *
 * A swing runs between its foot's stance at the step's start and at its
 * landing, and those two stances are the ones the pose shows at those seconds
 * only when they are settled under the same pelvis. The pose settles the
 * pelvis on the shifted root; the ends settled on the unshifted one leave a
 * foot touched down on a stance some millimetres from the swing's last pose:
 * measured, a body pushed forward showed its stepping leg's knee jump 12.8 mm
 * at the landing, 0.52 s.
 */
export function prepareStaggerFeet(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMovieMotionHumanActionContext["entry"],
  recovery: IStaggerRecovery,
  bend: Record<StaggerFeetBendEntry, IAutoMovieVector3>,
): (shift?: (t: number) => IAutoMovieVector3) => StaggerFeet {
  const posture: IAutoMovieMotionHumanPosture = entry.posture;
  const lean: ReturnType<typeof staggerLean> = staggerLean(
    body,
    entry,
    recovery,
    bend,
  );
  const entered: ReturnType<typeof readStrikingEntryFeet> =
    readStrikingEntryFeet(entry);
  const rising: number = readStaggerRise(body);
  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const ground: ReturnType<typeof prepareWalkReachGround> =
    prepareWalkReachGround(body);
  const pelvis: ReturnType<typeof prepareWalkReachPelvis> =
    prepareWalkReachPelvis(body);
  const tilt: ReturnType<typeof prepareWalkReachHeldTilt> =
    prepareWalkReachHeldTilt(body);
  const swingReaches: Record<
    AutoMovieHumanSide,
    ReturnType<typeof walkReachPrepareSwing>
  > = {
    left: walkReachPrepareSwing(body, "left"),
    right: walkReachPrepareSwing(body, "right"),
  };
  const dorsal: ReturnType<typeof prepareStaggerDorsal> =
    prepareStaggerDorsal(body);
  const initial: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalPlant>> = {
    left: dorsal.place.left(entered.left),
    right: dorsal.place.right(entered.right),
  };
  const landings: readonly IStaggerDorsalPlant[] = recovery.steps.map(
    (step: IStaggerRecoveryStep): IStaggerDorsalPlant =>
      dorsal.place[step.side](step.to),
  );
  const schedule: Record<AutoMovieHumanSide, IStaggerRecoveryFoot> = {
    left: prepareStaggerRecoveryFoot(recovery.steps, "left"),
    right: prepareStaggerRecoveryFoot(recovery.steps, "right"),
  };
  const heading: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: posture.yaw,
  })({ x: 0, y: 0, z: 1 });

  function settle(
    t: number,
    feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot>,
    at: ReturnType<typeof lean> = lean(t),
    shift?: IAutoMovieVector3,
  ): IWalkReachGround {
    const root: IAutoMovieVector3 =
      shift === undefined
        ? at.root
        : { x: at.root.x + shift.x, y: at.root.y, z: at.root.z + shift.z };
    return ground(
      root,
      pelvis(
        root,
        posture.yaw,
        posture.joints.hips ?? [0, 0, 0],
        feet,
      ),
      feet,
      {},
      undefined,
      (
        root: IAutoMovieVector3,
        yaw: number,
        joints: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
      ): ReturnType<typeof tilt> => tilt(root, yaw, joints, at.trunk),
      // Each planted ankle bends as far as the weight it bears lets it
      // (`staggerDorsal`).
      dorsal.read(recovery.pressure(t), feet),
    );
  }
  function standing(
    t: number,
  ): Record<AutoMovieHumanSide, IStaggerDorsalPlant> {
    return readStaggerStandingFeet(schedule, initial, landings, t);
  }
  return (shift?: (t: number) => IAutoMovieVector3): StaggerFeet => {
    // Every recovery step's settled endpoints, raised-start walking swing
    // curve, nonzero-travel normal and bow under the plan's shift, each
    // endpoint settled as the pose settles it.
    function end(side: AutoMovieHumanSide, t: number): IWalkFootEnd {
      return settle(t, standing(t), undefined, shift?.(t)).stances[side]().end;
    }
    const prepared: IStaggerFeetStep[] = recovery.steps.map(
      (step: IStaggerRecoveryStep): IStaggerFeetStep => {
        const from: IWalkFootEnd = end(step.side, step.start);
        const to: IWalkFootEnd = end(step.side, step.land);
        const raised: IWalkFootEnd = {
          ...from,
          ankle: { ...from.ankle, y: from.ankle.y + STAGGER_FOOT_CLEARANCE },
        };
        const travel: IAutoMovieVector3 = {
          x: to.ankle.x - from.ankle.x,
          y: 0,
          z: to.ankle.z - from.ankle.z,
        };
        const size: number = AutoMovieEngineVector3.length(travel);
        const normal: IAutoMovieVector3 =
          size > 1e-9
            ? { x: -travel.z / size, y: 0, z: travel.x / size }
            : heading;
        const at: (share: number) => IAutoMovieMotionHumanWalkFoot.IFoot =
          prepareWalkFootSwing(body, step.side, {
            from: raised,
            velocity: { x: 0, y: 0, z: 0 },
            to,
            end: (1 - rising) * (step.land - step.start),
            lift: STAGGER_FOOT_LIFT,
          });

        // The step's closed-form bow around the foot standing through its
        // swing (`staggerSwingBow`).
        const stance: AutoMovieHumanSide =
          step.side === "left" ? "right" : "left";
        const bow: number = staggerSwingBow(
          body,
          step,
          standing(step.start)[stance].placement,
          normal,
          prepareSwungAt(jerk.share, rising, step, from, at, normal, 0),
        );
        return {
          normal,
          bow,
          swung: prepareSwungAt(jerk.share, rising, step, from, at, normal, bow),
        };
      },
    );
    function scheduled(
      t: number,
    ): Record<AutoMovieHumanSide, IStaggerDorsalFoot> {
      const out: Record<AutoMovieHumanSide, IStaggerDorsalFoot> = standing(t);
      for (const side of ["left", "right"] as const) {
        const place: number | undefined = schedule[side].swinging(t);
        if (place !== undefined) out[side] = prepared[place]!.swung(t);
      }
      return out;
    }
    return {
      settle,
      standing,
      scheduled,
      solve: (t: number, shifted?: IAutoMovieVector3): ISolveResult => {
        const feet: Record<AutoMovieHumanSide, IStaggerDorsalFoot> =
          scheduled(t);
        const at: ReturnType<typeof lean> = lean(t);
        const trunk: ISolveTrunk = at.trunk;

        // The pelvis reads a swinging foot's claim where it stands, not where
        // it flies: at the place it left until mid-swing and at its landing
        // after, the claim's weight being none at mid-swing
        // (`walkReach.weight`), so the lowering is continuous at lift-off and
        // touch-down alike.
        const claims: Record<AutoMovieHumanSide, IStaggerDorsalFoot> = {
          ...feet,
        };
        for (const side of ["left", "right"] as const) {
          const foot: IStaggerDorsalFoot = feet[side];
          if (foot.swing === undefined) continue;
          const { step, swing, ratio }: IStaggerDorsalSwing = foot;
          claims[side] = {
            placement: swing.u < 0.5 ? step.from : step.to,
            toes: 0,
            swing,
            ratio,
            step,
          };
        }
        const settled: IWalkReachGround = settle(t, claims, at, shifted);
        const stances: ISolveResult["stances"] = {
          left: settled.stances.left(),
          right: settled.stances.right(),
        };
        const reached: Record<AutoMovieHumanSide, IWalkFootEnd> = {
          left: stances.left.end,
          right: stances.right.end,
        };
        for (const side of ["left", "right"] as const) {
          const foot: IStaggerDorsalFoot = feet[side];
          if (foot.swing === undefined) continue;
          reached[side] = swingReaches[side](
            settled,
            foot,
            foot.ratio,
          );
        }
        return { feet, settled, stances, reached, trunk, ease: at.ease };
      },
    };
  };
}

/*
 * Prepare a step's raised-start walking swing at action-local seconds under a
 * signed lateral bow in metres: the foot rises by CLEARANCE over the rising
 * share, then follows the prepared swing plus the 16_share^2_(1-share)^2
 * lateral bump, resting at both endpoints, so it is continuous at lift-off
 * and at touch-down.
 * Parameter rising: The share of a swing a foot rises in.
 * Parameter step: The recovery step.
 * Parameter from: The foot's settled end at the step's start.
 * Parameter at: The prepared walking swing by its share.
 * Parameter normal: The unit the bow displaces the ankle along: the step's
 * travel turned a quarter turn, or the entry's heading for a step in place.
 * Parameter bow: The signed lateral bow, metres.
 * Returns: The reader of the swinging foot at a second.
 */
function prepareSwungAt(
  minimumJerk: (u: number) => number,
  rising: number,
  step: IStaggerRecoveryStep,
  from: IWalkFootEnd,
  at: (share: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
  normal: IAutoMovieVector3,
  bow: number,
): (t: number) => IStaggerDorsalSwing {
  const CLEARANCE: typeof STAGGER_FOOT_CLEARANCE = STAGGER_FOOT_CLEARANCE;
  const swingTime: number = step.land - step.start;
  const travel: number = 1 - rising;
  return (t: number): IStaggerDorsalSwing => {
    const u: number = (t - step.start) / swingTime;
    const ratio: number = Math.max(0, (u - rising) / travel);
    const swung: IAutoMovieMotionHumanWalkFoot.IFoot =
      u < rising
        ? {
            placement: {
              ankle: {
                ...from.ankle,
                y:
                  from.ankle.y +
                  CLEARANCE * minimumJerk(u / rising),
              },
              rotation: from.rotation,
            },
            toes: from.toes,
          }
        : at(ratio);
    const bump: number = 16 * ratio * ratio * (1 - ratio) * (1 - ratio);
    return {
      ...swung,
      placement: {
        ...swung.placement,
        ankle: AutoMovieEngineVector3.add(
          swung.placement.ankle,
          AutoMovieEngineVector3.scale(normal, bow * bump),
        ),
      },

      // The pelvis reads the swing from its lift-off on: a foot still
      // rising bears its claim on the hips as a stance does.
      swing: { u: ratio, off: step.start, on: step.land },
      ratio: u,
      step,
    };
  };
}

/*
 * The record of `IStaggerFeetStep`'s site: one step's prepared swing reader,
 * normal and bow.
 */
type IStaggerFeetStep = {
  normal: IAutoMovieVector3;
  bow: number;
  swung: (t: number) => IStaggerDorsalSwing;
};

/*
 * The alternatives of `StaggerFeetBendEntry`'s site.
 */
type StaggerFeetBendEntry = "pitch" | "roll";
