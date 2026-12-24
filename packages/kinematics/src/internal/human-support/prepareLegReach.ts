import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareStanceJoints } from "../human-stance/prepareStanceJoints";
import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";

// Hold a seated pelvis and fit the front of the shank against a body site.
export function prepareLegReach(
  input: ISupportInput,
  { props }: Extract<IHumanAction.Part, { type: "reachLeg" }>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { rig, row, times, root, bones, end } = input;
  const { side, stages } = props;
  const fail = (kind: string, reason: string) =>
    motionFailure(
      "motion.reachLeg",
      kind,
      side,
      "a stationary seat and measured shin goals",
      reason,
    );
  if (
    row.entryBase !== "seated" ||
    props.knee ||
    props.fold !== undefined ||
    props.shift ||
    !stages.length
  )
    return fail(
      "service",
      "The requested leg trajectory needs a different support or bend law.",
    );
  const lower = `${side}LowerLeg` as const;
  const upper = `${side}UpperLeg` as const;
  const foot = `${side}Foot` as const;
  const hipBone = bones[Index[upper]];
  const shank = bones[Index[lower]];
  const ankle = bones[Index[foot]];
  const radius = rig.measures?.get("shankRadius");
  if (!hipBone || !shank || !ankle || !radius || radius <= 0)
    return fail("reference", "Missing shank dimensions.");

  const distal = Rigid.prepareLocalPoint(Rigid.bone(shank))(
    ankle.worldPosition,
  );
  const thighLen: number = V.distance(
    hipBone.worldPosition,
    shank.worldPosition,
  );
  const shankLen: number = V.distance(shank.worldPosition, ankle.worldPosition);
  const model = prepareStanceJoints(input, new Set([upper, lower]));
  // The first two stance coordinates are pelvis pitch and roll. Both
  // are prescribed by the seat and must stay out of the Jacobian.
  const entry = model.angles(0, 0, {}, false).slice(2);
  const unpack = (x: readonly number[]) => model.unpack([0, 0, ...x]);
  const project = (x: readonly number[]): number[] =>
    model.project([0, 0, ...x]).slice(2);
  const start = props.start === undefined ? row.entry : times.get(props.start);
  if (start === undefined || start < row.entry || start >= end)
    return fail("timing", "Invalid leg launch.");

  const variables: K.IArticulatedJacobianVariable[] = [];
  for (const link of model.links) {
    for (const axis of link.active) {
      variables.push({ type: "joint", bone: link.bone, axis });
    }
  }
  const analyticJacobian = rig.skeleton
    ? K.prepareArticulatedJacobian({
        skeleton: rig.skeleton,
        jointAxes: AutoMovieGeometryHumanoidJointAxes,
        restFrames: AutoMovieHumanoidRestFrame,
        variables,
      })
    : undefined;

  const knots = [{ time: start, x: entry }];
  const contacts: Reader.IContact[] = [];
  // Ceres 70d6efc7c7 projected LM with Pinocchio b4a22836a5 analytic Jacobian.
  const solve = K.prepareDescendDigitTasks(entry.length, project);

  for (const stage of stages) {
    if (
      stage.type !== "goal" ||
      stage.touch ||
      stage.fixedWrist ||
      stage.goal.effector.type !== "shin" ||
      stage.goal.effector.side !== side ||
      stage.goal.target.type !== "site" ||
      (stage.goal.target.entity ?? row.performer) !== row.performer ||
      stage.goal.freedom ||
      stage.goal.setback ||
      stage.goal.retreat ||
      stage.goal.approach ||
      stage.goal.tolerance ||
      stage.goal.margin ||
      stage.goal.delay
    )
      return fail("service", "The leg goal needs a stationary shin contact.");
    const site = rig.sites.get(stage.goal.target.site);
    if (!site) return fail("reference", "Missing shin target site.");
    for (
      let bone: typeof site.bone | null = site.bone;
      bone;
      bone = rig.parents.get(bone) ?? null
    )
      if (bone === upper)
        return fail("reference", "The shin needs an independent body site.");
    const a = times.get(stage.start);
    const b = stage.end === undefined ? a : times.get(stage.end);
    const prior = knots.at(-1)!;
    if (
      a === undefined ||
      b === undefined ||
      prior.time >= a ||
      a > b ||
      b > end
    )
      return fail("timing", "Invalid leg contact window.");
    const fraction = stage.goal.effector.at;
    if (fraction === undefined)
      return fail("service", "The contact needs a declared point along the shin.");
    if (fraction < 0 || fraction > 1)
      return fail("range", "The site lies outside the shin.");
    const frame = input.station(stage.goal.target)?.frame;
    if (!frame) return fail("reference", "Missing target frame.");
    const target = Rigid.prepareRelative(root)(
      stage.goal.offset ? Rigid.prepareCompose(frame)(stage.goal.offset) : frame,
    );
    const normal = Q.rotateVector(target.rotation, {
      x: 0,
      y: stage.goal.align === "frame" ? 1 : -1,
      z: 0,
    });
    // Local anterior shin surface point along the clinical shin frame.
    const shinForward = { x: 0, y: 0, z: 1 };
    const point = V.add(V.scale(distal, fraction), { x: 0, y: 0, z: radius });

    // Audit #13: analytic two-bone sagittal seed before projected LM.
    const seeds: (readonly number[])[] = [];
    const subLen: number = Math.hypot(fraction * shankLen, radius);
    const hipToTarget = V.subtract(target.position, hipBone.worldPosition);
    const targetDist: number = V.length(hipToTarget);
    if (
      thighLen > 0 &&
      subLen > 0 &&
      Math.abs(thighLen - subLen) < targetDist &&
      targetDist < thighLen + subLen
    ) {
      const { lift, bend } = Triangle.prepareSolveTwoBoneIK(
        thighLen,
        subLen,
      )(targetDist);
      const down: number = -hipToTarget.y;
      const forwardDist: number = hipToTarget.z;
      const hipFlex: number = lift + Math.atan2(forwardDist, down) / Q.DEG2RAD;
      const hipAbd: number =
        (side === "left" ? 1 : -1) *
        (Math.atan2(hipToTarget.x, Math.hypot(down, forwardDist)) / Q.DEG2RAD);
      const kneeFlex: number = 180 - bend;
      const analyticSeed: number[] = [...prior.x];
      for (const link of model.links) {
        const base: number = link.from - 2;
        for (const [idx, axis] of link.active.entries()) {
          if (link.bone === upper && axis === "flexion")
            analyticSeed[base + idx] = hipFlex;
          else if (link.bone === upper && axis === "abduction")
            analyticSeed[base + idx] = hipAbd;
          else if (link.bone === lower && axis === "flexion")
            analyticSeed[base + idx] = kneeFlex;
        }
      }
      seeds.push(project(analyticSeed));
    }
    seeds.push(prior.x);

    const nVars: number = entry.length;
    function read(x: readonly number[]) {
      const joints = unpack(x);
      const resolved = model.resolve(joints);
      const link = resolved[Index[lower]]!;
      const worldPoint = Rigid.preparePoint(Rigid.bone(link))(point);
      const delta = V.subtract(worldPoint, target.position);
      const worldForward = Q.rotateVector(link.worldRotation, shinForward);
      const turn = V.subtract(worldForward, normal);
      const secondary = [
        turn.x,
        turn.y,
        turn.z,
        ...x.map((v, i) => (v - entry[i]!) * Q.DEG2RAD),
      ];
      const jacobian = analyticJacobian
        ? (): number[][] => {
            const evalJac = analyticJacobian.evaluate({
              joints: [...model.fixed, ...joints],
              bones: resolved,
              bonesInRootFrame: false,
            });
            const totalRows: number = 3 + secondary.length;
            const rows: number[][] = new Array<number[]>(totalRows);
            for (let r: number = 0; r < totalRows; ++r)
              rows[r] = new Array<number>(nVars).fill(0);
            evalJac.pointRows(lower, worldPoint, rows, 0, 1);
            evalJac.directionRows(lower, worldForward, 1, rows, 3);
            for (let c: number = 0; c < nVars; ++c) rows[6 + c]![c] = Q.DEG2RAD;
            return rows;
          }
        : undefined;
      return {
        primary: [delta.x, delta.y, delta.z],
        secondary,
        jacobian,
      };
    }

    let bestResult: ReturnType<typeof solve> | undefined;
    let bestMiss: number = Infinity;
    for (const seed of seeds) {
      let cachedX: number[] | undefined;
      let cachedReading: ReturnType<typeof read> | undefined;
      const matchesCached = (v: readonly number[]): boolean =>
        cachedX !== undefined &&
        cachedX.length === v.length &&
        cachedX.every((val, idx) => val === v[idx]);
      const candidate = solve({
        start: seed,
        prepare: (v, _needJacobian, isNewPoint) => {
          if (!isNewPoint && cachedReading !== undefined && matchesCached(v))
            return;
          cachedX = [...v];
          cachedReading = read(v);
        },
        read: (v) =>
          cachedReading !== undefined && matchesCached(v)
            ? cachedReading
            : read(v),
        secondaryAfterPrimary: true,
        maxIterations: 50,
        tolerance: () => Film.FILM_REFINEMENT,
        skipFinalJacobian: true,
      });
      const candMiss = candidate.metrics.primaryNorm;
      const candValid =
        candMiss <= Film.FILM_REFINEMENT &&
          model.valid(unpack(candidate.values));
      if (!bestResult || candValid || candMiss < bestMiss) {
        bestResult = candidate;
        bestMiss = candMiss;
      }
      if (candValid) break;
    }

    const result = bestResult!;
    const x = [...result.values];
    const joints = unpack(x);
    const miss = result.metrics.primaryNorm;

    // Audit #13 & Policy C: separate ROM violation, solver undecided
    // (budget/singular/minRadius), and converged endpoint infeasibility.
    if (!model.valid(joints)) {
      return fail(
        "range",
        `The fitted shin joint exceeds its clinical ROM (endpoint miss ${miss} m, termination ${result.termination}).`,
      );
    }
    if (miss > Film.FILM_REFINEMENT) {
      if (
        result.termination === "maxIterations" ||
        result.termination === "singular" ||
        result.termination === "minRadius"
      ) {
        return fail(
          "undecided",
          `Shin fit did not converge within budget (${result.termination}, iterations ${result.metrics.iterations}, miss ${miss} m).`,
        );
      }
      return fail(
        "reach",
        `The joint-limited shin misses the goal by ${miss} m (${result.termination}).`,
      );
    }

    knots.push({ time: a, x });
    if (b > a) knots.push({ time: b, x });
    // Publish declared shin self-contact so audits can inspect the gap/clearance.
    contacts.push({
      performer: row.performer,
      action: row.action,
      counterpart: row.performer,
      part: lower,
      start: a,
      end: b,
      kind: "bear",
      support: {
        kind: "person",
        subject: row.performer,
        type: "bone",
        bone: site.bone,
      },
    });
  }

  if (props.back !== undefined) {
    const back = times.get(props.back);
    if (back === undefined || knots.at(-1)!.time >= back || back > end)
      return fail("timing", "Invalid plant return.");
    knots.push({ time: back, x: entry });
  }

  // Certify joint ROM over every interpolated segment between knots.
  for (let i = 1; i < knots.length; ++i) {
    const a = knots[i - 1]!.x;
    const b = knots[i]!.x;
    const mid = a.map((v, j) => 0.5 * (v + b[j]!));
    if (!model.valid(unpack(mid))) {
      return fail(
        "range",
        `Interpolated shin transition violates clinical ROM between ${knots[i - 1]!.time} s and ${knots[i]!.time} s.`,
      );
    }
  }

  const zero = { x: 0, y: 0, z: 0 };
  const rest = Sampling.prepareMinimumJerk();
  return {
    success: true,
    value: {
      contacts,
      footfalls: [],
      knots: knots.map((k) => k.time),
      at(second) {
        const i = knots.findIndex((k) => k.time >= second);
        const b = knots.at(i)!;
        const a = knots[i - 1];
        let x = b.x;
        if (a && a.x !== b.x && second < b.time) {
          const share = rest.share((second - a.time) / (b.time - a.time));
          x = a.x.map((v, j) => v + share * (b.x[j]! - v));
        }
        return {
          root,
          velocity: zero,
          angularVelocity: zero,
          joints: [...model.fixed, ...unpack(x)],
          limbs: {},
        };
      },
    },
  };
}
