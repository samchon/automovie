import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLadder,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFramePrepare } from "../../posture/internal/humanFramePrepare";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";

/*
 * The ladder a prop declares, where it stands at a film second.
 * Parameter context: The action's context.
 * Parameter subject: The ladder's prop subject.
 * Returns: The ladder.
 * When the prop is no fixture, declares fewer than two
 * rungs, leans more than `UPRIGHT` or spaces its rungs outside OSHA's band.
 */
export function HumanLadder(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  subject: string,
): IAutoMovieMotionHumanLadder.ILadder {
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  if (read.prop.fixed !== true)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ladder",
      value: subject,
      feasible: null,
      reason: `${subject} is not a fixture, so the hands that grip its rungs would carry it off`,
      fix: "place the ladder as a fixture (`fixed: true`)",
    });
  const frame: IAutoMovieRigidTransform = read.frame(context.start);
  const rungs: IAutoMovieAffordance[] = (read.prop.affordances ?? [])
    .filter((a: IAutoMovieAffordance): boolean => /^rung\d+$/.test(a.id))
    .sort(
      (a: IAutoMovieAffordance, b: IAutoMovieAffordance): number =>
        Number(a.id.slice(4)) - Number(b.id.slice(4)),
    );
  if (rungs.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ladder",
      value: subject,
      feasible: {
        kind: "alternatives",
        values: (read.prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `${subject} declares ${rungs.length} rungs; a ladder climbed has at least two, named rung1 upward`,
      fix: "give the ladder rungs named rung1, rung2 and up",
    });
  function world(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
    );
  }
  const first: IAutoMovieVector3 = world(rungs[0]!.frame.translation);
  const rise: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    world(rungs[1]!.frame.translation),
    first,
  );
  const spacing: number = AutoMovieEngineVector3.length(rise);
  AutoMovieMotionHumanRefusal.Bound.within("spacing", spacing, 0.25, 0.36, "m");
  const lean: number =
    (Math.acos(Math.min(1, Math.max(-1, rise.y / spacing))) * 180) / Math.PI;
  AutoMovieMotionHumanRefusal.Bound.within("lean", lean, 0, HumanLadder.UPRIGHT, "degrees");
  const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      rungs[0]!.frame.rotation,
    ),
    { x: 0, y: 1, z: 0 },
  );
  const yaw: number = (Math.atan2(-out.x, -out.z) * 180) / Math.PI;
  const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, yaw),
    { x: 1, y: 0, z: 0 },
  );
  const material: IAutoMovieMotionHumanLadder.IRung[] = rungs.map(
    (
      rung: IAutoMovieAffordance,
      index: number,
    ): IAutoMovieMotionHumanLadder.IRung => {
      const center: IAutoMovieVector3 = world(rung.frame.translation);
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        rung.frame.rotation,
      );
      const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        {
          x: 1,
          y: 0,
          z: 0,
        },
      );
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        along,
        AutoMovieEngineVector3.dot(along, lateral) < 0 ? -1 : 1,
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        {
          x: 0,
          y: 1,
          z: 0,
        },
      );
      const radius: number = (rung.aperture ?? 2 * HumanLadder.RUNG) / 2;
      const width: number = rung.length ?? Infinity;
      if (
        rung.id !== `rung${index + 1}` ||
        Math.abs(axis.y) > 0.5 ||
        radius <= 0 ||
        width <= 0
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "ladder",
          value: rung.id,
          reason:
            "rung IDs must be consecutive, with positive material dimensions and a transverse axis",
          fix: "author each usable bar from rung1 upward",
        });
      const crown: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(
            { x: 0, y: 1, z: 0 },
            AutoMovieEngineVector3.scale(axis, axis.y),
          ),
        ),
        radius,
      );
      return { id: rung.id, center, axis, normal, crown, radius, width };
    },
  );
  for (let index: number = 2; index < material.length; ++index) {
    const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      material[index]!.center,
      material[index - 1]!.center,
    );
    const gap: number = AutoMovieEngineVector3.length(step);
    AutoMovieMotionHumanRefusal.Bound.within(`${material[index]!.id}.spacing`, gap, 0.25, 0.36, "m");
    AutoMovieMotionHumanRefusal.Bound.within(
      `${material[index]!.id}.lean`,
      (Math.atan2(Math.hypot(step.x, step.z), step.y) * 180) / Math.PI,
      0,
      HumanLadder.UPRIGHT,
      "degrees",
    );
  }
  return {
    frame: {
      origin: { ...first, y: first.y - spacing },
      yaw,
    },
    ahead: 0,
    spacing,
    count: rungs.length,
    radius: material[0]!.radius,
    width: material[0]!.width,
    rungs: material,
  };
}

/*
 * A ladder as a climb reads it off the scene's prop: a fixture whose rungs are
 * its `rung1` upward, each a bar facing the climber (`createLadder`'s
 * contacts), placed where the scene stands it.
 */
export namespace HumanLadder {
  /*
   * A rung's radius, metres, when the ladder's rung declares no aperture
   * (provisional).
   */
  export const RUNG: number = 0.015;

  /*
   * The most the rungs' line may lean from upright, degrees (provisional): a
   * fixed ladder's.
   */
  export const UPRIGHT: number = 5;

  /*
   * A rung's centre at a lateral place.
   * Parameter ladder: The ladder.
   * Parameter index: The rung, 1 the lowest; 0 is the floor under the rungs.
   * Parameter x: The lateral place in the ladder's frame, metres, `x` left.
   * Returns: World metres.
   */
  export function rung(
    ladder: IAutoMovieMotionHumanLadder.ILadder,
    index: number,
    x: number,
  ): IAutoMovieVector3 {
    return prepareRung(ladder)(index, x);
  }

  /*
   * Prepare the rung material read by one climb's footprint and grip plan.
   * Parameter ladder: The unchanged resolved ladder at the action's start.
   * Returns: A fresh world-metre rung centre for a rung index and local lateral
   * x in metres.
   */
  export function prepareRung(
    ladder: IAutoMovieMotionHumanLadder.ILadder,
  ): (
    index: number,
    x: number,
    surface?: "center" | "crown",
  ) => IAutoMovieVector3 {
    const frame: IHumanFramePrepared = humanFramePrepare(ladder.frame);
    const spacing: number = ladder.spacing;
    const ahead: number = ladder.ahead;
    const rungs: readonly IAutoMovieMotionHumanLadder.IRung[] | undefined =
      ladder.rungs;
    return (
      index: number,
      x: number,
      surface = "center",
    ): IAutoMovieVector3 => {
      const rung: IAutoMovieMotionHumanLadder.IRung | undefined =
        rungs?.[index - 1];
      if (rung === undefined)
        return frame.point({
          x,
          y: index * spacing + (surface === "crown" ? ladder.radius : 0),
          z: ahead,
        });
      const lane: number = Math.max(
        -rung.width / 2,
        Math.min(rung.width / 2, x),
      );
      const center: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        rung.center,
        rung.axis,
        lane,
      );
      return surface === "crown"
        ? AutoMovieEngineVector3.add(center, rung.crown)
        : center;
    };
  }
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "prop" | "start";
