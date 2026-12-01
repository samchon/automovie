import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanForce } from "../../perform/internal/HumanForce";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanTrunkPoseAbout } from "./humanTrunkPoseAbout";
import { humanForceExchangeEdge } from "./humanForceExchangeEdge";
import { humanForceExchangeDrawn } from "./humanForceExchangeDrawn";
import { humanForceExchangeSite } from "./humanForceExchangeSite";
import type { IHumanForceExchangeStance } from "./IHumanForceExchangeStance";
import type { IHumanForceExchangeAnswer } from "./IHumanForceExchangeAnswer";
import { humanForceExchangeStance } from "./humanForceExchangeStance";

/*
 * The pulled body's answer from `from` seconds since the action's start.
 *
 * Refuses with `parameter` on `outcome` when no sustained pull acts on the
 * body from `from` on, when a stated resist passes the base behind (with
 * the force range that can be resisted), or when a stated drawn pull ends
 * before the base breaks (with the force that breaks it in time).
 */
export function humanForceExchangeAnswer(
  context: IAutoMovieMotionHumanActionContext,
  from: number,
  stated?: IAutoMovieMotionHumanForce.Outcome,
): IHumanForceExchangeAnswer {
  const body: IAutoMovieMotionHumanBody = context.body;

  // The pull: the sustained forces open at the start, or the first to open
  // after it, answered from its onset.
  function sustained(
    f: IAutoMovieMotionHumanForce,
  ): f is IAutoMovieMotionHumanSustainedForce {
    return f.kind === "sustained";
  }
  const later: IAutoMovieMotionHumanSustainedForce[] = (
    context.forces?.(from, Number.POSITIVE_INFINITY) ?? []
  ).filter(sustained);
  const opened: number = (context.forces?.(from, from) ?? []).some(sustained)
    ? 0
    : Math.min(
        Number.POSITIVE_INFINITY,
        ...later.map(
          (f: IAutoMovieMotionHumanSustainedForce): number =>
            f.from - context.start - from,
        ),
      );
  const open: IAutoMovieMotionHumanSustainedForce[] =
    opened === Infinity
      ? []
      : (context.forces?.(from + opened, from + opened) ?? []).filter(
          sustained,
        );
  const at: number = context.start + from + opened;
  const sum: IAutoMovieVector3 = open.reduce(
    (s: IAutoMovieVector3, f: IAutoMovieMotionHumanSustainedForce) =>
      AutoMovieEngineVector3.add(s, HumanForce.at(f, at)),
    { x: 0, y: 0, z: 0 },
  );
  const force: number = Math.hypot(sum.x, sum.z);
  if (open.length === 0 || force <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: stated ?? null,
      feasible: null,
      reason: `an answer to a pull needs a sustained force on ${context.subject}, and none acts from ${from.toFixed(3)} s on`,
      fix: "give the pull as a sustained force on the performer (`AutoMovieMotionHumanForce.pull` on the partner's act, or the scene's forces)",
    });
  const direction: IAutoMovieVector3 = {
    x: sum.x / force,
    y: 0,
    z: sum.z / force,
  };
  const span: number =
    Math.min(
      ...open.map((f: IAutoMovieMotionHumanSustainedForce): number => f.to),
    ) - at;

  // The centre, the planted base and the pivot at the ankles, on the entry.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    context.entry.pose,
  );
  const stance: IHumanForceExchangeStance = humanForceExchangeStance(
    body,
    bones,
  );
  const feet = context.entry.feet;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(feet.left.ankle, feet.right.ankle),
    0.5,
  );
  const w: number = stance.frequency;
  const mass: number = stance.model.mass;
  const height: number = stance.centre.y - pivot.y;
  const forward: IAutoMovieVector3 = {
    x: Math.sin((entry.yaw * Math.PI) / 180),
    y: 0,
    z: Math.cos((entry.yaw * Math.PI) / 180),
  };
  // The body's right: +X is its left when it faces +Z.
  const right: IAutoMovieVector3 = { x: -forward.z, y: 0, z: forward.x };

  // The grips' mean height, where the pull acts.
  const grip: number =
    open
      .map(
        (f: IAutoMovieMotionHumanSustainedForce): number =>
          humanForceExchangeSite(body, bones, f.at).y,
      )
      .reduce((s: number, y: number): number => s + y, 0) / open.length;

  // The centre's shift across the facing per shift of the root, read on the
  // entry posture with its legs solved; the centre is read through an
  // iterative leg fit whose error is its place tolerance, so the forward
  // difference takes a step of sqrt(tolerance / height) of the centre's
  // height (Nocedal and Wright, Numerical Optimization, 2nd ed., 8.1). Read
  // once, when a draw across the facing first needs it.
  let across: number | undefined;
  function acrossShare(): number {
    if (across !== undefined) return across;
    const resolution: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution();
    const projection: IAutoMovieMotionHumanPosture.Projection =
      body.projection;
    function shown(root: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
        stance.model,
        poseBones(
          body,
          resolveHumanPosture(body, { ...entry, root }, undefined, {}, resolution).pose,
          resolution(),
        ),
      );
    }
    const h: number = Math.sqrt(
      (HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000) * height,
    );
    across =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          shown(
            AutoMovieEngineVector3.add(
              entry.root,
              AutoMovieEngineVector3.scale(right, h),
            ),
          ),
          shown(entry.root),
        ),
        right,
      ) / h;
    return across;
  }

  // The whole body moved by an offset of its centre along a direction: the
  // part along the facing tips it about the ankles, the part across moves
  // its root (`humanTrunkPoseAbout`).
  function shifted(
    along: IAutoMovieVector3,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    offset: number,
  ) => IAutoMovieMotionHumanPosture {
    const alongForward: number = AutoMovieEngineVector3.dot(along, forward);
    const alongRight: number = AutoMovieEngineVector3.dot(along, right);
    return (posture, offset) => {
      const tip: IAutoMovieMotionHumanPosture = humanTrunkPoseAbout(
        posture,
        pivot,
        {
          pitch:
            (Math.asin(
              Math.max(-1, Math.min(1, (offset * alongForward) / height)),
            ) *
              180) /
            Math.PI,
          roll: 0,
        },
      );
      if (alongRight === 0 || offset === 0) return tip;
      return {
        ...tip,
        root: AutoMovieEngineVector3.add(
          tip.root,
          AutoMovieEngineVector3.scale(
            right,
            (offset * alongRight) / acrossShare(),
          ),
        ),
      };
    };
  }

  // Resisted while the counter-lean's shift stays inside the base behind.
  const back: IAutoMovieVector3 = AutoMovieEngineVector3.scale(direction, -1);
  const behind: number = humanForceExchangeEdge(
    stance.centre,
    back,
    stance.base,
  );
  const shift: number =
    (force * grip) / (mass * AutoMovieEngineGravity.STANDARD);
  const resists: boolean = shift <= behind;
  const outcome: IAutoMovieMotionHumanForce.Outcome =
    stated ?? (resists ? "resist" : "drawn");
  if (outcome === "resist") {
    if (!resists)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "outcome",
        value: outcome,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: (mass * AutoMovieEngineGravity.STANDARD * behind) / grip,
          unit: "N",
        },
        reason: `a pull of ${force.toFixed(0)} N at ${grip.toFixed(2)} m moves the centre of pressure ${shift.toFixed(3)} m, past the base ${behind.toFixed(3)} m behind`,
        fix: "pull with less force, or let the body be drawn",
      });
    const lean: ((
    posture: IAutoMovieMotionHumanPosture,
    offset: number,
  ) => IAutoMovieMotionHumanPosture) = shifted(back);
    return {
      outcome,
      onset: opened,
      braced: opened + 1 / w,
      broken: Number.POSITIVE_INFINITY,
      force,
      direction,
      grip,
      span,
      stance,
      speed: 0,
      move: (posture, seconds) =>
        lean(
          posture,
          shift *
            AutoMovieEngineMotionSampling.minimumJerkShare(
              Math.min(1, Math.max(0, (seconds - opened) * w)),
            ),
        ),
    };
  }

  // Drawn: the base breaks where the extrapolated centre leaves it.
  const ahead: number = humanForceExchangeEdge(
    stance.centre,
    direction,
    stance.base,
  );
  const broken: number =
    Math.log1p((ahead * mass * w * w) / force) / w;
  if (!(broken <= span))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: outcome,
      feasible: {
        kind: "range",
        minimum:
          span > 0 && ahead > 0
            ? (ahead * mass * w * w) / Math.expm1(w * span)
            : null,
        maximum: null,
        unit: "N",
      },
      reason: `a pull of ${force.toFixed(0)} N for ${span.toFixed(3)} s breaks the base only after ${broken.toFixed(3)} s`,
      fix: "pull harder or for longer, or let the body resist",
    });
  const draw: ((
    posture: IAutoMovieMotionHumanPosture,
    offset: number,
  ) => IAutoMovieMotionHumanPosture) = shifted(direction);
  const offset = (seconds: number): number =>
    humanForceExchangeDrawn({
      mass,
      frequency: w,
      force,
      seconds: Math.min(broken, seconds - opened),
    }).offset;
  return {
    outcome,
    onset: opened,
    braced: opened + 1 / w,
    broken: opened + broken,
    force,
    direction,
    grip,
    span,
    stance,
    speed: humanForceExchangeDrawn({
      mass,
      frequency: w,
      force,
      seconds: broken,
    }).speed,
    move: (posture, seconds) => draw(posture, offset(seconds)),
  };
}
