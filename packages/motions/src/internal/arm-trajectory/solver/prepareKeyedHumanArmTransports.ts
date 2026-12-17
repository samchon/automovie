import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import {
  prepareHumanArmShapeNormal,
  readHumanArmShapeSegment,
} from "../../arm-shape/HumanArmShapes";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { ZERO } from "../../reference-frames/ZERO";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import { prepareLinks as humanArmTrajectorySweepPrepareLinks } from "../human-arm-trajectory-sweep/prepareLinks";
import type { IHumanArmSwivelKey } from "../kinematics/IHumanArmSwivelKey";
import type { IHumanArmSwivelKeyFrame } from "../kinematics/IHumanArmSwivelKeyFrame";
import { prepareHumanArmSweepEnds } from "../kinematics/prepareHumanArmSweepEnds";
import { prepareHumanArmSwivelKey } from "../kinematics/prepareHumanArmSwivelKey";
import { prepareHumanArmTrajectoryContactCircle } from "../prepareHumanArmTrajectoryContactCircle";
import { prepareReadHumanArmTravelStep } from "../prepareReadHumanArmTravelStep";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "../timing/HUMAN_ARM_TRAJECTORY_SPEED";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";

/**
 * Fit a refused trajectory's transports again in closed form, keyed. A
 * transport is a run of frames no hold prescribes, between the fixed first
 * frame, the holds and the fixed last frame. Its keys are its two ends, as the
 * holds were tracked, and every frame a key is added at. Between two keys each
 * frame keeps the laid trajectory's own wrist path, hand attitude, swivel and
 * flexion, moved by the keys' differences from the laid poses blended by the
 * minimum-jerk polynomial, and is placed by the two-bone fit
 * (`prepareHumanArmSwivelKey`). The model reads the whole trajectory again,
 * its sweeps included, as the trajectory's admission does. Where it still
 * fails inside a transport, a key is added at the middle of the first failing
 * run: the clear swivel nearest the frame before on the hand's place there
 * (`prepareHumanArmTrajectoryContactCircle`), as MoveIt's Cartesian
 * interpolator adds an IK state where an interval fails its check
 * (`cartesian_interpolator.cpp`, `validateAndImproveInterval`).
 * Parameter c: The action's geometry on the trajectory's frame grid.
 * Parameter prescribed: Whether every arm's site at a frame prescribes the
 *   hand's pose.
 * Returns: The reader of a trajectory whose holds were tracked: its reading
 *   with the transports keyed and placement checked. The caller checks
 *   pace before playback. No reading where a key frame has no clear
 *   swivel, a key would repeat, or the model refuses frames no transport
 *   holds.
 */
export function prepareKeyedHumanArmTransports(
  c: IHumanArmTrajectoryModelContext,
  prescribed: (g: number) => boolean,
): (
  laid: readonly (readonly (readonly number[])[])[],
  read: IHumanArmLaidTrajectoryRead,
  verdict: IHumanArmTrajectoryModelEvaluation,
) => IHumanArmTrajectoryReading | undefined {
  // The transports. The first frame is fixed, and so is the last unless the
  // action is open.
  const runs: IRun[] = [];
  const fixed = (g: number): boolean =>
    prescribed(g) || (g === c.n - 1 && !c.open);
  for (let g: number = 1; g < c.n; ) {
    if (fixed(g)) {
      ++g;
      continue;
    }
    const from: number = g;
    while (g < c.n && !fixed(g)) ++g;
    runs.push({ from, to: g - 1 });
  }
  const keyOf: ((k: number) => IHumanArmSwivelKeyFrame)[] = c.setups.map(
    (_: IAutoMovieMotionHumanArmGeometry.ISetup, a: number) =>
      prepareHumanArmSwivelKey(c, a),
  );
  const resolveOf: ReturnType<typeof prepareResolveHumanArmChain>[] =
    c.setups.map((setup: IAutoMovieMotionHumanArmGeometry.ISetup) =>
      prepareResolveHumanArmChain(setup),
    );
  return (
    laid: readonly (readonly (readonly number[])[])[],
    read: IHumanArmLaidTrajectoryRead,
    verdict: IHumanArmTrajectoryModelEvaluation,
  ): IHumanArmTrajectoryReading | undefined => {
    if (c.still) return undefined;
    // A transport's last frame, or the fixed frame after it, whose step from
    // the transport the sweep reads.
    const last = (run: IRun): number => Math.min(run.to + 1, c.n - 1);
    const failingIn = (
      evaluation: IHumanArmTrajectoryModelEvaluation,
      run: IRun,
    ): number | undefined => {
      for (let g: number = run.from; g <= last(run); ++g)
        if (evaluation.placementFailing[g]) return g;
      return undefined;
    };
    const open: IRun[] = runs.filter(
      (run: IRun): boolean => failingIn(verdict, run) !== undefined,
    );
    if (open.length === 0) return undefined;
    const base: readonly (readonly number[][])[] = read.x;
    const x: number[][][] = base.map((arm: readonly number[][]): number[][] => [
      ...arm,
    ]);
    // Each frame's own key, read once where a transport needs it.
    const own: (IHumanArmSwivelKey | undefined)[][] = base.map(
      (): (IHumanArmSwivelKey | undefined)[] => new Array(c.n),
    );
    function ownAt(a: number, k: number): IHumanArmSwivelKey | undefined {
      return (own[a]![k] ??= keyOf[a]!(k).read(base[a]![k]!));
    }
    // A key's difference from the frame's own pose, from two poses there.
    function shift(
      a: number,
      k: number,
      from: readonly number[],
      to: readonly number[],
    ): IShift | undefined {
      if (same(from, to)) return NONE;
      const was: IHumanArmSwivelKey | undefined =
        from === base[a]![k] ? ownAt(a, k) : keyOf[a]!(k).read(from);
      const now: IHumanArmSwivelKey | undefined = keyOf[a]!(k).read(to);
      if (was === undefined || now === undefined) return undefined;
      return {
        none: false,
        wrist: AutoMovieCoreVector3.subtract(now.wrist, was.wrist),
        hand: AutoMovieCoreQuaternion.multiply(
          now.hand,
          AutoMovieCoreQuaternion.inverse(was.hand),
        ),
        swivel: ((((now.swivel - was.swivel) % 360) + 540) % 360) - 180,
        flexion: now.flexion - was.flexion,
      };
    }
    // Each transport's keys in ascending frames, with each arm's difference.
    const keys: IKey[][] = [];
    for (const run of open) {
      const ends: IKey[] = [];
      for (const k of run.to + 1 < c.n
        ? [run.from - 1, run.to + 1]
        : [run.from - 1]) {
        const shifts: (IShift | undefined)[] = x.map(
          (_: number[][], a: number): IShift | undefined =>
            shift(a, k, laid[a]![k]!, base[a]![k]!),
        );
        if (shifts.some((s: IShift | undefined): boolean => s === undefined))
          return undefined;
        ends.push({ at: k, shifts: shifts as IShift[] });
      }
      keys.push(ends);
    }
    // Lay each transport's frames between its keys. An open action's frames
    // past its last key keep that key's difference.
    function lay(run: IRun, list: readonly IKey[]): boolean {
      for (let i: number = 0; i < list.length; ++i) {
        const left: IKey = list[i]!;
        const right: IKey | undefined = list[i + 1];
        const end: number = right?.at ?? run.to + 1;
        for (
          let k: number = Math.max(left.at + 1, run.from);
          k < end && k <= run.to;
          ++k
        )
          for (let a: number = 0; a < x.length; ++a) {
            const l: IShift = left.shifts[a]!;
            const r: IShift = right?.shifts[a] ?? l;
            if (l.none && r.none) {
              x[a]![k] = base[a]![k]!;
              continue;
            }
            const mine: IHumanArmSwivelKey | undefined = ownAt(a, k);
            if (mine === undefined) return false;
            const u: number =
              right === undefined
                ? 0
                : (c.times[k]! - c.times[left.at]!) /
                  (c.times[right.at]! - c.times[left.at]!);
            const s: number = u * u * u * (10 - 15 * u + 6 * u * u);
            const q: number[] | undefined = keyOf[a]!(k).place(
              {
                wrist: AutoMovieCoreVector3.add(
                  mine.wrist,
                  AutoMovieCoreVector3.prepareLerp(l.wrist, r.wrist)(s),
                ),
                hand: AutoMovieCoreQuaternion.multiply(
                  AutoMovieCoreQuaternion.prepareSlerp(l.hand, r.hand)(s),
                  mine.hand,
                ),
                swivel: mine.swivel + l.swivel + s * (r.swivel - l.swivel),
                flexion: mine.flexion + l.flexion + s * (r.flexion - l.flexion),
              },
              base[a]![k]!,
            );
            if (q === undefined) return false;
            x[a]![k] = q;
          }
      }
      return true;
    }
    let reading: IHumanArmTrajectoryModelEvaluation = verdict;
    let before: readonly (readonly (readonly number[])[])[] = base;
    for (;;) {
      for (let r: number = 0; r < open.length; ++r)
        if (!lay(open[r]!, keys[r]!)) return undefined;
      const changed: boolean[] = Array.from(
        { length: c.n },
        (_: unknown, k: number): boolean =>
          x.some(
            (arm: number[][], a: number): boolean =>
              !same(arm[k]!, before[a]![k]!),
          ),
      );
      const evaluation: IHumanArmTrajectoryModelEvaluation =
        changed.some((laid: boolean): boolean => laid)
          ? read.evaluate(x, { reading, laid: changed })
          : reading;
      if (evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
        return { x, evaluation };
      reading = evaluation;
      before = x.map((arm: number[][]): number[][] => [...arm]);
      // A key at the middle of each transport's first failing run.
      let added: boolean = false;
      for (let r: number = 0; r < open.length; ++r) {
        const run: IRun = open[r]!;
        const first: number | undefined = failingIn(evaluation, run);
        if (first === undefined) continue;
        let end: number = first;
        while (end + 1 <= last(run) && evaluation.placementFailing[end +
          1])
          ++end;
        const m: number = Math.min(
          run.to,
          Math.max(run.from, Math.floor((first + end) / 2)),
        );
        const list: IKey[] = keys[r]!;
        if (list.length >= 16) return undefined;
        if (list.some((key: IKey): boolean => key.at === m)) return undefined;
        const shifts: IShift[] = [];
        const clears: number[][] = [];
        for (let a: number = 0; a < x.length; ++a) {
          const placed: ReturnType<ReturnType<(typeof resolveOf)[number]>> =
            resolveOf[a]!(c.frames[a]![m]!)(x[a]![m]!);
          // A neighbouring free station will move with this correction.
          // Only an existing key constrains the new pose directly. The
          // next full reading checks both re-laid intervals and their pace.
          const checkOutgoing: boolean = list.some(
            (key: IKey): boolean => key.at === m + 1,
          );
          const checkIncoming: boolean = list.some(
            (key: IKey): boolean => key.at === m - 1,
          );
          let outgoingAccept:
            | ((coordinates: readonly number[]) => boolean)
            | undefined;
          if (checkOutgoing) {
            const placeHere: ReturnType<
              ReturnType<typeof preparePlaceHumanArm>
            > = preparePlaceHumanArm(c.setups[a]!)(c.frames[a]![m]!);
            const nextPlaced: IAutoMovieMotionHumanArmGeometry.IPlaced =
              evaluation.placed[a]?.[m + 1] ??
              preparePlaceHumanArm(c.setups[a]!)(c.frames[a]![m + 1]!)(
                x[a]![m + 1]!,
              );
            const outSweep: ReturnType<
              ReturnType<typeof humanArmTrajectorySweepPrepareLinks>
            > = humanArmTrajectorySweepPrepareLinks(
              c, a, [m, m + 1], HUMAN_ARM_TRAJECTORY_TOLERANCE,
            )(m, [m + 1]);
            const placedSlice: IAutoMovieMotionHumanArmGeometry.IPlaced[] =
              new Array(c.n);
            placedSlice[m + 1] = nextPlaced;
            const travel: ReturnType<typeof prepareReadHumanArmTravelStep> =
              prepareReadHumanArmTravelStep(
                c.frames[a]![m]!,
                c.frames[a]![m + 1]!,
              );
            const limit: number = evaluation.steps[m]!.distance;
            outgoingAccept = (coordinates: readonly number[]): boolean => {
              const here: IAutoMovieMotionHumanArmGeometry.IPlaced = placeHere(coordinates);
              placedSlice[m] = here;
              for (const probe of HUMAN_ARM_TRAJECTORY_SPEED)
                if (AutoMovieCoreVector3.length(travel(
                  here.probes[probe]![0], nextPlaced.probes[probe]![0],
                )) > limit) return false;
              return outSweep(placedSlice).length === 0;
            };
          }
          const clearAt = (
            point: IAutoMovieVector3,
            rotation: IAutoMovieQuaternion = placed.hand,
            free: boolean = false,
          ): number[] | undefined => {
            const site: IHumanArmTrajectoryModelSite = {
              point,
              contact: ZERO,
              rotation,
              disc: 0,
            };
            return prepareHumanArmTrajectoryContactCircle(
              {
                ...c,
                sites: c.sites.map(
                  (
                    sites: readonly (IHumanArmTrajectoryModelSite | undefined)[],
                    i: number,
                  ): (IHumanArmTrajectoryModelSite | undefined)[] =>
                    i === a
                      ? sites.map(
                          (
                            asked: IHumanArmTrajectoryModelSite | undefined,
                            g: number,
                          ): IHumanArmTrajectoryModelSite | undefined =>
                            g === m ? site : asked,
                        )
                      : [...sites],
                ),
              },
              a,
              m,
              free && !checkIncoming ? undefined : m - 1,
              outgoingAccept,
              true,
            )(x[a]![free && !checkIncoming ? m : m - 1]!)[0];
          };
          let clear: number[] | undefined = clearAt(placed.wrist);
          // When the laid wrist itself penetrates a moving obstacle (such as a
          // rising thigh during a mount), offset it along the penetration
          // witness normal inside the shoulder reach annulus before handing off
          // to TrajOpt SQP (MoveIt2 cartesian_interpolator.cpp).
          if (clear === undefined) {
            let worstDepthMm: number = 0;
            let escapeNormal: IAutoMovieVector3 | undefined;
            let witness: IAutoMovieVector3 | undefined;
            const threshold: number =
              HUMAN_ARM_TRAJECTORY_SKIN + HUMAN_ARM_TRAJECTORY_TOLERANCE;
            const item = evaluation.pairs[a]?.[m];
            if (item !== undefined) {
              for (const embedded of item.embedded) {
                if (
                  embedded.rested ||
                  embedded.short <= threshold ||
                  embedded.short <= worstDepthMm
                )
                  continue;
                const candidate: IAutoMovieVector3 =
                  embedded.direction ??
                  AutoMovieCoreVector3.subtract(embedded.shape.centre, embedded.point);
                const len: number = AutoMovieCoreVector3.length(candidate);
                if (len <= 1e-9) continue;
                worstDepthMm = embedded.short;
                witness =
                  embedded.owner === "hand" ? embedded.point : undefined;
                escapeNormal = AutoMovieCoreVector3.scale(candidate, 1 / len);
              }
              const frame = c.frames[a]![m]!;
              const placedArm = evaluation.placed[a]?.[m];
              for (const pair of item.deepest) {
                if (
                  pair.rested ||
                  pair.short <= threshold ||
                  pair.short <= worstDepthMm
                )
                  continue;
                const shape = frame.shapes[pair.shape];
                if (shape === undefined) continue;
                const probePoint: IAutoMovieVector3 =
                  placedArm?.probes[pair.probe]?.[0] ?? placed.wrist;
                const candidate: IAutoMovieVector3 =
                  prepareHumanArmShapeNormal(frame, pair.shape)(probePoint);
                const len: number = AutoMovieCoreVector3.length(candidate);
                if (len <= 1e-9) continue;
                worstDepthMm = pair.short;
                witness =
                  readHumanArmShapeSegment(frame, pair.probe) === "hand" ? probePoint : undefined;
                escapeNormal = AutoMovieCoreVector3.scale(candidate, 1 / len);
              }
            }
            for (const stepIdx of [m - 1, m]) {
              const sweptList = evaluation.swept[a]?.[stepIdx];
              if (sweptList === undefined) continue;
              for (const swept of sweptList) {
                const shortMm: number = 1000 * (swept.lower - swept.clear);
                if (
                  shortMm <= HUMAN_ARM_TRAJECTORY_TOLERANCE ||
                  shortMm <= worstDepthMm
                )
                  continue;
                if (swept.from !== m && swept.other !== m) continue;
                const shape: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
                  c.frames[a]![stepIdx]!.shapes[swept.shape];
                if (shape === undefined) continue;
                const candidate: IAutoMovieVector3 =
                  prepareHumanArmSweepEnds(shape)(swept)[swept.from === m
                    ? 0
                    : 1];
                const len: number = AutoMovieCoreVector3.length(candidate);
                if (len <= 1e-9) continue;
                worstDepthMm = shortMm;
                witness = readHumanArmShapeSegment(c.frames[a]![m]!, swept.probe) === "hand"
                  ? evaluation.placed[a]![m]!.probes[swept.probe]?.[0] : undefined;
                escapeNormal = AutoMovieCoreVector3.scale(candidate, 1 / len);
              }
            }
            if (escapeNormal !== undefined) {
              const setup: IAutoMovieMotionHumanArmGeometry.ISetup = c.setups[a]!;
              const upperLen: number = AutoMovieCoreVector3.length(
                setup.rest.lower.translation,
              );
              const lowerLen: number = AutoMovieCoreVector3.length(
                setup.rest.hand.translation,
              );
              const minReach: number = Math.abs(upperLen - lowerLen) + 0.015;
              const maxReach: number = upperLen + lowerLen - 0.015;
              const clampReach = (
                target: IAutoMovieVector3,
              ): IAutoMovieVector3 => {
                const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
                  target,
                  placed.shoulder,
                );
                const dist: number = AutoMovieCoreVector3.length(offset);
                if (dist <= 1e-9 || (dist >= minReach && dist <= maxReach))
                  return target;
                const clamped: number = Math.min(
                  maxReach,
                  Math.max(minReach, dist),
                );
                return AutoMovieCoreVector3.addScaled(
                  placed.shoulder,
                  offset,
                  clamped / dist,
                );
              };
              const baseShift: number = worstDepthMm / 1000 + 0.025;
              const lifted: IAutoMovieVector3 = AutoMovieCoreVector3.normalize({
                x: escapeNormal.x,
                y: escapeNormal.y + 0.5,
                z: escapeNormal.z,
              });
              const proposals: readonly IAutoMovieVector3[] = [
                clampReach(
                  AutoMovieCoreVector3.addScaled(
                    placed.wrist,
                    escapeNormal,
                    baseShift,
                  ),
                ),
                clampReach(
                  AutoMovieCoreVector3.addScaled(
                    placed.wrist,
                    lifted,
                    baseShift + 0.035,
                  ),
                ),
                clampReach(
                  AutoMovieCoreVector3.addScaled(
                    placed.wrist,
                    escapeNormal,
                    baseShift + 0.06,
                  ),
                ),
              ];
              // Rotate the obstructed hand about the wrist toward its
              // offset witness (Schulman et al. 2014, section IV-B).
              // Refit the residual translation after that rotation.
              if (witness !== undefined) {
                const lever: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
                  witness,
                  placed.wrist,
                );
                const moved: IAutoMovieVector3 =
                  AutoMovieCoreVector3.addScaled(
                    lever,
                    escapeNormal,
                    worstDepthMm / 1000,
                  );
                const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
                  lever,
                  moved,
                );
                const sine: number = AutoMovieCoreVector3.length(axis);
                if (sine > 0) {
                  const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
                    AutoMovieCoreVector3.scale(axis, 1 / sine),
                  )(Math.atan2(sine, AutoMovieCoreVector3.dot(lever, moved)) * 180 / Math.PI);
                  const displacement: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
                    moved,
                    AutoMovieCoreQuaternion.rotateVector(turn, lever),
                  );
                  clear = clearAt(
                    clampReach(AutoMovieCoreVector3.add(placed.wrist, displacement)),
                    AutoMovieCoreQuaternion.multiply(turn, placed.hand),
                    true,
                  );
                }
              }
              for (const proposal of proposals) {
                if (clear !== undefined) break;
                clear = clearAt(proposal, placed.hand, true);
              }
            }
          }
          // No swivel or geometric escape clears the hand's place: the
          // transport's admissible set is empty there, and the optimiser has it.
          if (clear === undefined) return undefined;
          const moved: IShift | undefined = shift(a, m, base[a]![m]!, clear);
          if (moved === undefined) return undefined;
          shifts.push(moved);
          clears.push(clear);
        }
        // The key frame holds its clear pose exactly; the frames about it are
        // laid again between their keys.
        for (let a: number = 0; a < x.length; ++a) x[a]![m] = clears[a]!;
        const after: number = list.findIndex(
          (key: IKey): boolean => key.at > m,
        );
        if (after === -1) list.push({ at: m, shifts });
        else list.splice(after, 0, { at: m, shifts });
        added = true;
      }
      // The model refuses frames no transport holds.
      if (!added) return undefined;
    }
  };
}

/**
 * A transport: a run of frames no hold prescribes.
 */
interface IRun {
  /**
   * The run's first frame.
   */
  from: number;
  /**
   * The run's last frame.
   */
  to: number;
}

/**
 * A transport's key: a frame and each arm's difference there.
 */
interface IKey {
  /**
   * The key's frame.
   */
  at: number;
  /**
   * Each arm's difference from its own pose at the frame.
   */
  shifts: IShift[];
}

/**
 * A key's difference from a frame's own pose.
 */
interface IShift {
  /**
   * Whether the key is the frame's own pose.
   */
  none: boolean;
  /**
   * The wrist's displacement in the parent frame, metres.
   */
  wrist: IAutoMovieVector3;
  /**
   * The hand's turn in the parent frame, applied on the left.
   */
  hand: IAutoMovieQuaternion;
  /**
   * The swivel's change, degrees, the shorter way.
   */
  swivel: number;
  /**
   * The flexion's change, degrees.
   */
  flexion: number;
}

/**
 * No difference.
 */
const NONE: IShift = {
  none: true,
  wrist: ZERO,
  hand: { x: 0, y: 0, z: 0, w: 1 },
  swivel: 0,
  flexion: 0,
};

/**
 * Whether two coordinate vectors are equal.
 */
function same(a: readonly number[], b: readonly number[]): boolean {
  if (a === b) return true;
  for (let i: number = 0; i < a.length; ++i) if (a[i] !== b[i]) return false;
  return a.length === b.length;
}
