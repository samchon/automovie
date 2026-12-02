import {
  AutoMovieEngineMath,
  AutoMovieEnginePopulationFormation,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Prepare one member as a phase-shifted rigid copy of its template.
 * Parameter props: The template reader, admitted clock and entering frame.
 * Returns: A read of the instance at an action second.
 */
export function prepareInstancePosture<Body extends object>(
  props: prepareInstancePosture.IInput<Body>,
): (t: number) => IAutoMovieMotionHumanPosture {
  const { name, template, entered, start, end, lag, turnLimit, rate } = props;
  const readable: prepareInstancePosture.Reader | undefined =
    template.posture?.bind(template);
  if (readable === undefined || template.body !== props.body)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "of",
      value: name,
      reason:
        readable === undefined
          ? `${name}'s placed posture cannot be read here`
          : `${name} is on another body, whose limbs the instance would carry`,
      fix: "instance a template of the same body from the same pool",
    });
  // Bound after narrowing: the hoisted `shown` below reads it.
  const read: prepareInstancePosture.Reader = readable;

  function shown(t: number): IAutoMovieMotionHumanPosture {
    return read(start + t - lag);
  }
  const first: IAutoMovieMotionHumanPosture = shown(0);
  for (let k: number = 1; k <= Math.ceil(end * rate); ++k) {
    const yaw: number = shown(Math.min(end, k / rate)).yaw;
    const turned: number = Math.abs(
      AutoMovieEngineMath.wrapDegrees(yaw - first.yaw),
    );
    if (turned > turnLimit)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "of",
        value: name,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: turnLimit,
          unit: "degrees",
        },
        reason: `${name} turns ${turned.toFixed(1)} degrees ${(k / rate).toFixed(3)} s into the span, so a rigid copy would no longer stand in its place`,
        fix: "perform the member in full through the turn",
      });
  }

  const turn: number = entered.yaw - first.yaw;
  const offset: IAutoMovieVector3 =
    AutoMovieEnginePopulationFormation.prepareRotateFormationLocalOffset(
      -first.yaw,
    )({
      x: entered.root.x - first.root.x,
      y: 0,
      z: entered.root.z - first.root.z,
    });
  const turned: ReturnType<
    typeof AutoMovieEnginePopulationFormation.prepareRotateFormationLocalOffset
  > = AutoMovieEnginePopulationFormation.prepareRotateFormationLocalOffset(
    turn,
  );
  const spin: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 1, z: 0 },
  )(turn);
  return (t: number): IAutoMovieMotionHumanPosture => {
    const source: IAutoMovieMotionHumanPosture = shown(
      Math.min(end, Math.max(0, t)),
    );
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      source.root,
      AutoMovieEnginePopulationFormation.prepareRotateFormationLocalOffset(
        source.yaw,
      )(offset),
    );
    function move(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        root,
        turned(AutoMovieEngineVector3.subtract(point, source.root)),
      );
    }
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const limb of LIMBS) {
      const goal: IAutoMovieHumanLimbGoal | undefined = source.limbs[limb];
      if (goal === undefined) continue;
      if (goal.clear !== undefined || goal.rests !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "of",
          value: name,
          reason: `${name}'s ${limb} keeps clear of or rests on colliders of its own place`,
          fix: "perform the member in full while its limbs work against the scene",
        });
      limbs[limb] =
        goal.on !== undefined
          ? goal
          : {
              ...goal,
              point: move(goal.point),
              bend: move(goal.bend),
              ...(goal.rotation === undefined
                ? {}
                : {
                    rotation: AutoMovieEngineQuaternion.multiply(
                      spin,
                      goal.rotation,
                    ),
                  }),
            };
    }
    return { ...source, root, yaw: source.yaw + turn, limbs };
  };
}

/*
 * Inputs of the rigid copy's preparation.
 */
export namespace prepareInstancePosture {
  /*
   * Read the template's posture at a film second.
   */
  export type Reader = (t: number) => IAutoMovieMotionHumanPosture;

  /*
   * The body identity and posture function of the template member.
   */
  export interface ITemplate<Body extends object> {
    /*
     * Body object shared by both members.
     */
    body: Body;

    /*
     * The template's placed posture reader, when available.
     */
    posture?: Reader;
  }

  /*
   * The placed member and the clock on which it reads the template.
   */
  export interface IInput<Body extends object> {
    /*
     * Template subject id, used in a refusal.
     */
    name: string;

    /*
     * Template member to copy.
     */
    template: ITemplate<Body>;

    /*
     * This member's body identity.
     */
    body: Body;

    /*
     * This member's entering world origin and heading.
     */
    entered: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">;

    /*
     * The instance's zero on the film clock, seconds.
     */
    start: number;

    /*
     * The end of the instance on its own clock, seconds.
     */
    end: number;

    /*
     * How far before the instance's clock to read, seconds.
     */
    lag: number;

    /*
     * Maximum heading drift over the template span, degrees.
     */
    turnLimit: number;

    /*
     * Rate used to check the template's displayed heading, frames per second.
     */
    rate: number;
  }
}

/*
 * Limbs whose world goals follow a rigid instance.
 */
const LIMBS: readonly AutoMovieHumanLimb[] = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
];
