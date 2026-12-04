import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieAffordance,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStiltWalk,
  IAutoMovieMotionPropWear,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareDanceFootworkFeet } from "../../internal/dance-choreography/prepareDanceFootworkFeet";
import { danceFootworkCompose } from "../../internal/dance-choreography/danceFootworkCompose";
import { danceFootworkOver } from "../../internal/dance-choreography/danceFootworkOver";
import { ExerciseKey } from "./ExerciseKey";

/*
 * A walk on stilts. Each foot stands strapped on its stilt's platform and
 * carries the stilt with it, so the stilts' tips are the only floor contacts;
 * the feet bear on the platforms' height as on a raised floor. The steps are
 * short, `STEP` hip heights, on the stance's own wide base, one every `PERIOD`
 * seconds with the foot in the air over `SWING` of it, lifted `LIFT` metres so
 * the tip clears the floor; the hips ride over the feet and the arms are held a
 * little out for balance. Standing still is stepping in place: a stop at the
 * start steps each foot where it stands.
 *
 * Refused: a stilt with no `foot` or `tip`, and an entry foot not standing on
 * its stilt's platform.
 */
export namespace stiltWalk {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "stiltWalk";

  /*
   * Cancel table: from the last step, into another stilt walk.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [{ target: "stiltWalk", window: "fromRelax", blend: "smooth" }],
    });

  /*
   * A step, hip heights (provisional: shorter than a walk's on the stilts'
   * longer lever).
   */
  export const STEP: number = 0.35;

  /*
   * Seconds a step (provisional).
   */
  export const PERIOD: number = 0.8;

  /*
   * The share of a step the stepping foot is up (provisional).
   */
  export const SWING: number = 0.5;

  /*
   * How high a stepping stilt's tip lifts, metres (provisional).
   */
  export const LIFT: number = 0.08;

  /*
   * How far an entry foot may stand off its platform, metres.
   */
  export const ON: number = 0.06;

  /*
   * A stilt walk's steps.
   */
  export interface IPacing {
    /*
     * The natural step, `STEP` hip heights, metres.
     */
    step: number;

    /*
     * The steps, at least two, enough to cover the way by default.
     */
    steps: number;

    /*
     * Each stride, metres.
     */
    stride: number;

    /*
     * The walk's seconds: a `PERIOD` a step and half of one to settle.
     */
    duration: number;
  }

  /*
   * Pace a stilt walk over a way.
   * Parameter length: The way's level length, metres.
   * Parameter hip: The walker's hip height, metres.
   * Parameter asked: The steps asked, if any.
   * Returns: The pacing.
   * When the steps are no whole number.
   */
  export function pacing(
    length: number,
    hip: number,
    asked: number | undefined,
  ): IPacing {
    const step: number = STEP * hip;
    const steps: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "steps",
      asked ?? Math.max(2, Math.ceil(length / step) + 1),
    );
    return {
      step,
      steps,
      stride: length / Math.max(1, steps - 1),
      duration: steps * PERIOD + PERIOD / 2,
    };
  }
  /*
   * Plan a stilt walk.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When a stilt lacks its foot or tip, an entry foot is
   * off its platform, or the step count is not a positive whole number.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStiltWalk.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanStiltWalk.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const ankle: number = body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
    const top: Record<AutoMovieHumanSide, number> = {
      left: platform(context, p.stilts.left, "left", ankle),
      right: platform(context, p.stilts.right, "right", ankle),
    };

    // The way: from the feet's middle to the stop, short steps.
    const start: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      context.entry.feet.left.ankle,
      context.entry.feet.right.ankle,
    )(0.5);
    const way: IAutoMovieVector3 = {
      x: p.to.x - start.x,
      y: 0,
      z: p.to.z - start.z,
    };
    const length: number = AutoMovieEngineVector3.length(way);
    const along: IAutoMovieVector3 =
      length > 1e-6
        ? AutoMovieEngineVector3.normalize(way)
        : AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
              entry.yaw,
            ),
            {
              x: 0,
              y: 0,
              z: 1,
            },
          );
    const { steps, stride, duration }: stiltWalk.IPacing = pacing(
      length,
      body.measure.hipHeight,
      p.steps,
    );
    // Each side's keys as asked: a key leaves its place `SWING` of a step
    // before the next one lands.
    const asked: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanDanceFootKey[]
    > = {
      left: [stood(context, "left")],
      right: [stood(context, "right")],
    };
    const instants: IAutoMovieMotionClockInstant[] = [];
    // Footfall k: the right foot first, each foot passing the other by a
    // stride, the last one closing beside it.
    for (let k: number = 1; k <= steps; k++) {
      const side: AutoMovieHumanSide = k % 2 === 1 ? "right" : "left";
      const reach: number = Math.min(length, k * stride);
      const at: number = (k - 1) * PERIOD + SWING * PERIOD;
      const from: IAutoMovieMotionHumanFoot.IPlacement = asked[side][0]!.place;
      asked[side].push({
        time: at,
        leave: Infinity,
        place: {
          ankle: AutoMovieEngineVector3.add(
            from.ankle,
            AutoMovieEngineVector3.scale(along, reach),
          ),
          rotation: from.rotation,
        },
        bears: true,
        clearance: LIFT,
      });
      instants.push({ name: `step${k}`, time: at });
    }
    function sealed(
      list: readonly IAutoMovieMotionHumanDanceFootKey[],
    ): IAutoMovieMotionHumanDanceFootKey[] {
      return list.map(
        (
          key: IAutoMovieMotionHumanDanceFootKey,
          i: number,
        ): IAutoMovieMotionHumanDanceFootKey => ({
          ...key,
          leave:
            i + 1 < list.length
              ? Math.max(key.time, list[i + 1]!.time - SWING * PERIOD)
              : duration,
        }),
      );
    }
    const keys: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanDanceFootKey[]
    > = { left: sealed(asked.left), right: sealed(asked.right) };
    instants.push({ name: "relax", time: duration - PERIOD / 2 });

    const arms: IAutoMovieMotionHumanPosture["joints"] = ExerciseKey.prepareFrom(
      body,
    )({}, { shoulder: 15, raise: 35, elbow: 30 }).joints;
    const trajectory: IAutoMovieMotionHumanDanceTrajectory = {
      end: duration,
      left: keys.left,
      right: keys.right,
      hips: (): IAutoMovieVector3 => entry.root,
      yaw: (): number => entry.yaw,
      joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
      instants,
    };
    // The feet bear at the platforms' height; each stilt is strapped on its
    // foot, riding it from the start as a worn prop.
    const support = {
      kind: "ground",
      height: (top.left + top.right) / 2,
    } as const;
    const feet = prepareDanceFootworkFeet(body, trajectory, support);
    const plan: IAutoMovieMotionHumanActionPlan = danceFootworkCompose(
      body,
      entry,
      {
        ...trajectory,
        hips: danceFootworkOver(body, context.entry, trajectory.yaw, feet, 0),
      },
      support,
      feet,
    );
    const wears: IAutoMovieMotionPropWear[] = (["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionPropWear => ({
        prop: p.stilts[side],
        bone: side === "left" ? "leftFoot" : "rightFoot",
        start: 0,
      }),
    );
    return { ...plan, wears };
  }

  /*
   * The entry stance's key.
   */
  function stood(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStiltWalk.IParams>,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanDanceFootKey {
    return {
      time: 0,
      leave: Infinity,
      place: {
        ankle: context.entry.feet[side].ankle,
        rotation: context.entry.feet[side].rotation,
      },
      bears: true,
      clearance: 0,
    };
  }

  /*
   * A stilt's platform height, checked under its foot.
   */
  function platform(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStiltWalk.IParams>,
    subject: string,
    side: AutoMovieHumanSide,
    ankle: number,
  ): number {
    const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const placed: IAutoMovieRigidTransform = read.frame(context.offset);
    function find(id: string): IAutoMovieVector3 {
      const found: IAutoMovieAffordance | undefined = (
        read.prop.affordances ?? []
      ).find((a: IAutoMovieAffordance): boolean => a.id === id);
      if (found === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "stilts",
          value: subject,
          reason: `${subject} declares no ${id}`,
          fix: "wear stilts that declare a foot platform and a tip",
        });
      return AutoMovieEngineVector3.add(
        placed.position,
        AutoMovieEngineQuaternion.rotateVector(
          placed.rotation,
          found.frame.translation,
        ),
      );
    }
    const foot: IAutoMovieVector3 = find("foot");
    find("tip");
    const at: IAutoMovieVector3 = context.entry.feet[side].ankle;
    const off: number = Math.hypot(at.x - foot.x, at.z - foot.z);
    const high: number = Math.abs(at.y - ankle - foot.y);
    if (off > ON + 0.1 || high > ON)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "stilts",
        value: subject,
        reason: `the ${side} foot stands ${(off * 1000).toFixed(0)} mm beside and ${(high * 1000).toFixed(0)} mm off its stilt's platform`,
        fix: "stand on the stilts before walking on them",
      });
    return foot.y;
  }
}
