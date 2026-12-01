import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { humanArmObservationLongest } from "./humanArmObservationLongest";
import { HUMAN_ARM_PLANNED_STEP } from "./HUMAN_ARM_PLANNED_STEP";
import { humanArmPlayedGrasp } from "./humanArmPlayedGrasp";
import { prepareHumanArmPlayed } from "./prepareHumanArmPlayed";
import { aimHumanArms } from "./aimHumanArms";
import { motionHumanArmBase } from "./motionHumanArmBase";
import { fitHumanLimb } from "../../posture/internal/fitHumanLimb";
import type { IHumanArmPlannedAtResult } from "./IHumanArmPlannedAtResult";
import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";
import type { IHumanArmPlannedReads } from "./IHumanArmPlannedReads";
import type { IHumanArmPlannedReadsScope } from "./IHumanArmPlannedReadsScope";

/*
 * The readings of an arms' plan (`AutoMovieMotionHumanArmPlanned.planned`),
 * each made once per exact instant however often the plan and its refinement
 * ask: the posture so far with the planned arms left out and its pose, each
 * arm's goal as the plan perceives it, each arm's own fit there, the reach's
 * and the return's longest probe arc, and the base each arm is read against
 * with the finger state of each planned hand, read from the plan's body, span,
 * arms, prefix posture and borrowed readers.
 * Parameter scope: What the plan builds its readings from.
 * Returns: The readings.
 */
export function motionHumanArmPlannedReads(
  scope: IHumanArmPlannedReadsScope,
): IHumanArmPlannedReads {
  const {
    body,
    span,
    carries,
    before,
    resolution,
    projection,
  }: IHumanArmPlannedReadsScope = scope;
  // A posture with the planned arms left out.
  function without(
    p: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    if (
      carries.every(
        (carry: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean =>
          p.limbs[`${carry.side}Arm`] === undefined,
      )
    )
      return p;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...p.limbs };
    for (const c of carries) delete limbs[`${c.side}Arm`];
    return { ...p, limbs };
  }

  // Each instant's posture so far and its pose with the planned arms left
  // out, the base each arm is read against, and each arm's goal there as
  // the plan perceives it, each read once however often the plan and its
  // refinement ask (each arm's goals by aimHumanArms, with the posture).
  const read: Map<number, IHumanArmPlannedReadEntry> = scope.known ?? new Map();
  // The instant resolved last and its limbs' seeds: an instant within a
  // frame of it continues those fits instead of sweeping every swivel
  // again, the frame-to-frame coherence an animation system's IK keeps
  // (Aristidou et al. 2018, "Inverse kinematics techniques in computer
  // graphics: a survey", Comput. Graph. Forum 37:35, section 7; the
  // feasible swivel nearest the previous one, Tolani, Goswami and Badler
  // 2000, section 3.2.4). An instant farther from it is solved cold.
  let latest: ILatest | undefined;
  function at(t: number): IHumanArmPlannedAtResult {
    let found: IHumanArmPlannedAtFound | undefined = read.get(t);
    if (found === undefined) {
      const posture: IAutoMovieMotionHumanPosture = before(
        t,
        undefined,
        resolution,
        projection,
      );
      const near: IAutoMovieMotionHumanResolveHumanPosture.INear =
        latest !== undefined && Math.abs(t - latest.seconds) <= CONTINUED
          ? continuing(latest.seeds)
          : {};
      const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolveHumanPosture(body, without(posture), undefined, near, resolution);
      found = {
        posture,
        pose: solved.pose,
        goals: aimHumanArms(carries, posture, t, resolution, projection),
      };
      latest = { seconds: t, seeds: solved.seeds };
      read.set(t, found);
    }
    return found;
  }
  // A goal family read at the values the planner chose for its key.
  const choice: ReadonlyMap<string, readonly number[]> | undefined =
    scope.choice;
  // Arm `a`'s goal at second `t`: the goal solved with the instant's
  // posture, its family read at the chosen values.
  function aimed(a: number, t: number): IAutoMovieHumanLimbGoal {
    const goal: IAutoMovieHumanLimbGoal = at(t).goals[a]!;
    if (choice === undefined) return goal;
    const family: IAutoMovieHumanLimbGoal.IFamily | undefined = goal.family;
    if (family === undefined) return goal;
    const values: readonly number[] | undefined = choice.get(family.key);
    return values === undefined ? goal : family.at(values);
  }
  const fits: Map<number, IAutoMovieMotionHumanArmAngles.IAngles>[] =
    carries.map(
      (): Map<number, IAutoMovieMotionHumanArmAngles.IAngles> => new Map(),
    );

  /*
   * Travel and the initial guess share only completed fits of the same cached
   * endpoint inputs.
   */
  function fitted(
    a: number,
    t: number,
  ): IAutoMovieMotionHumanArmAngles.IAngles {
    let found: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
      fits[a]!.get(t);
    if (found === undefined) {
      const p: IAutoMovieMotionHumanPosture = at(t).posture;
      const c: IAutoMovieMotionHumanArmPlanned.IPlanned = carries[a]!;
      // One planned arm stands alone on the base already resolved without
      // it: the rest of the body is that base's, so only the arm is fitted
      // (the limbs fit in order and nothing reads an arm fitted last).
      // Two planned arms neither of which rides the other are each the
      // same: the posture solve of one arm's goal, where the posture so
      // far gives the other planned arm no goal, fits that one arm on the
      // very base with the other arm as placed (`refitHumanPosture`). A
      // riding pair, or a posture that already aims the other arm, keeps
      // the posture solve.
      const apart: boolean =
        carries.length === 2 &&
        carries.every(
          (o: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean =>
            o.on === undefined,
        ) &&
        carries.every(
          (o: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean =>
            o === c || p.limbs[`${o.side}Arm`] === undefined,
        );
      found = humanArmAnglesAngles(
        carries.length === 1
          ? fitHumanLimb(
              body,
              at(t).pose,
              `${c.side}Arm`,
              aimed(a, t),
              ["left", "right"],
              undefined,
              undefined,
              resolution,
            ).pose
          : apart
            ? fitHumanLimb(
                body,
                at(t).pose,
                `${c.side}Arm`,
                aimed(a, t),
                [c.side === "left" ? "right" : "left"],
                undefined,
                undefined,
                resolution,
              ).pose
            : resolveHumanPosture(body, {
                  ...p,
                  limbs: { ...p.limbs, [`${c.side}Arm`]: aimed(a, t) },
                }, undefined, undefined, resolution).pose,
        c.side,
      );
      fits[a]!.set(t, found);
    }
    return found;
  }
  function travel(t: number, sign: -1 | 1): number {
    let longest: number = 0;
    const p: IAutoMovieMotionHumanPosture = at(t).posture;
    carries.forEach(
      (c: IAutoMovieMotionHumanArmPlanned.IPlanned, a: number): void => {
        const fit: IAutoMovieMotionHumanArmAngles.IAngles = fitted(a, t);
        const rest: IAutoMovieMotionHumanArmAngles.IAngles =
          sign === 1 ? c.rest : (c.back ?? c.rest);
        // The longest probe arc of the blend, read on the base without this
        // arm: the planner's own where it plans one arm, solved here for two.
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...p.limbs };
        delete limbs[`${c.side}Arm`];
        const base: IAutoMoviePose =
          carries.length === 1
            ? at(t).pose
            : resolveHumanPosture(body, { ...p, limbs }, undefined, undefined, resolution).pose;
        longest = Math.max(
          longest,
          humanArmObservationLongest(
            body,
            base,
            c.side,
            rest,
            fit,
            resolution,
          ),
        );
      },
    );
    return longest;
  }

  // Each instant's base, one record however often the refinement reads it,
  // so the frames built on it are built once (`HumanArmFrame.of`).
  const bases: Map<number, HumanArmTrajectory.IProblem["bases"][number]> =
    new Map();
  // Each instant's finger state of each planned hand, set as its base is
  // built: the hand is read by it there and shown with it
  // (`AutoMovieMotionHumanArmPlayed`), shaped from the entry pose's own
  // fingers over the reach.
  const fingers: Map<number, IAutoMovieMotionHumanPosture["joints"][]> =
    new Map();
  function base(t: number): HumanArmTrajectory.IProblem["bases"][number] {
    let found: HumanArmTrajectory.IProblem["bases"][number] | undefined =
      bases.get(t);
    if (found === undefined) {
      const goals: IAutoMovieHumanLimbGoal[] = carries.map(
        (
          _: IAutoMovieMotionHumanArmPlanned.IPlanned,
          a: number,
        ): IAutoMovieHumanLimbGoal => aimed(a, t),
      );
      // On the reach the hand is shaped during its transport, by the arm's
      // own weight (`IAutoMovieMotionHumanArmCarry.ICarry`, Jeannerod 1984):
      // from the fingers of the rest it enters with (weight 0, read off the
      // displayed entry pose, the predecessor's hand) to the hand this action
      // shapes (weight 1). So the entry check, the first frame and the played
      // digits read the hand on screen at the cut, and the fingers do not
      // snap to the action's hand a frame later.
      const shaped: IAutoMovieMotionHumanPosture["joints"][] = carries.map(
        (
          c: IAutoMovieMotionHumanArmPlanned.IPlanned,
          a: number,
        ): IAutoMovieMotionHumanPosture["joints"] =>
          humanArmPlayedGrasp(
            body,
            at(t).pose,
            at(t).posture,
            c.side,
            (): IAutoMovieMotionHumanArmAngles.IAngles => fitted(a, t),
          ),
      );
      const states: IAutoMovieMotionHumanPosture["joints"][] = carries.map(
        (
          c: IAutoMovieMotionHumanArmPlanned.IPlanned,
          a: number,
        ): IAutoMovieMotionHumanPosture["joints"] =>
          reaching(c, t)
            ? prepareHumanArmPlayed(
                [0, 1],
                [{ ...c.rest.fingers }, shaped[a]!],
              )(c.weight(t))
            : shaped[a]!,
      );
      fingers.set(t, states);
      // On the hold the hand lies on what its goal lays it on: those
      // segments are its contact there, and obstacles on the way. What no
      // human body carries (a prop, an animal) is kept clear of too.
      found = motionHumanArmBase(
        carries.reduce(
          (
            pose: IAutoMoviePose,
            c: IAutoMovieMotionHumanArmPlanned.IPlanned,
            a: number,
          ): IAutoMoviePose =>
            HumanArmClearance.fingered(pose, c.side, states[a]!),
          at(t).pose,
        ),
        goals,
        carries.map((c: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean =>
          holding(c, t),
        ),
      );
      // The speed bound reads the fingertip of the hand the action shapes, not
      // the fingers' change of shape the blend shows: no arm joint makes that
      // change, so the arm is not slowed for it (`IBase.tip`).
      if (
        carries.some((c: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean =>
          reaching(c, t),
        )
      ) {
        const tip: IAutoMoviePose = carries.reduce(
          (
            pose: IAutoMoviePose,
            c: IAutoMovieMotionHumanArmPlanned.IPlanned,
            a: number,
          ): IAutoMoviePose =>
            HumanArmClearance.fingered(pose, c.side, shaped[a]!),
          at(t).pose,
        );
        const own: HumanArmTrajectory.IProblem["bases"][number] = found;
        found = {
          ...own,
          tip,
          ...(own.arms === undefined
            ? {}
            : {
                arms: own.arms.map(
                  (
                    arm: HumanArmTrajectory.IProblem["bases"][number],
                  ): HumanArmTrajectory.IProblem["bases"][number] => ({
                    ...arm,
                    tip,
                  }),
                ),
              }),
        };
      }
      bases.set(t, found);
    }
    return found;
  }
  // Whether an arm is on its reach from the rest it enters with at a second,
  // that rest carrying the entry pose's fingers: from the span's first
  // instant until its hold. A hold from the first instant already has the
  // hand on its site, shaped by it.
  function reaching(
    c: IAutoMovieMotionHumanArmPlanned.IPlanned,
    t: number,
  ): boolean {
    return (
      t >= span.start - 1e-9 &&
      !holding(c, t) &&
      t < (c.span ?? span).ready &&
      c.rest.fingers !== undefined &&
      Object.keys(c.rest.fingers).length !== 0
    );
  }
  // Each arm holds over its own span where it states one (a hold handed
  // from one hand to the other), the group's otherwise.
  function holding(
    c: IAutoMovieMotionHumanArmPlanned.IPlanned,
    t: number,
  ): boolean {
    const own: IAutoMovieMotionHumanArmPlanned.ISpan = c.span ?? span;
    return t >= own.ready - 1e-9 && t <= own.relax + 1e-9;
  }
  return {
    without,
    read,
    at,
    aimed,
    fitted,
    travel,
    bases,
    fingers,
    base,
    holding,
  };
}

interface IHumanArmPlannedAtFound {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
  goals: readonly IAutoMovieHumanLimbGoal[];
}

/*
 * The spacing of the trajectory's waypoints, seconds at most: the frame grid
 * (`AutoMovieMotionHumanArmTrajectory.STEP`).
 */
const STEP: number = HUMAN_ARM_PLANNED_STEP;

/*
 * How far from the instant resolved last an instant's base continues its fits,
 * seconds: a frame of the grid and a half, so the next frame does and a
 * refinement's far instant does not.
 */
const CONTINUED: number = 1.5 * STEP;

/*
 * The instant whose base was resolved last and the seed each of its limbs' fits
 * chose.
 */
interface ILatest {
  /*
   * Its second.
   */
  seconds: number;

  /*
   * Each fitted limb's seed there.
   */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
}

/*
 * Each limb's fit a frame away continued from its seed, refined to the cold
 * sweep's own resolution; a limb with no seed is solved cold.
 */
function continuing(
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
): IAutoMovieMotionHumanResolveHumanPosture.INear {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
  for (const [limb, seed] of Object.entries(seeds) as [
    AutoMovieHumanLimb,
    IAutoMovieSwivelSeed | null | undefined,
  ][])
    if (seed !== null && seed !== undefined)
      out[limb] = {
        ...seed,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      };
  return out;
}
