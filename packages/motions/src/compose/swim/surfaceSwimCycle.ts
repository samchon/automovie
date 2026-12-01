import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanArmPhrase } from "../internal/AutoMovieMotionHumanArmPhrase";
import { AutoMovieMotionHumanHead } from "../internal/AutoMovieMotionHumanHead";
import { AutoMovieMotionHumanJoints } from "../internal/AutoMovieMotionHumanJoints";

/* The repeated body motion of surface crawl and treading. */
export namespace surfaceSwimCycle {
  /*
   * A crawl cycle's seconds (provisional).
   */
  export const CYCLE: number = 1.4;

  /*
   * The pull's share of the crawl cycle (provisional).
   */
  export const PULL: number = 0.6;

  /*
   * The crawl's propulsive share of a cycle, the pull and push that end each
   * arm's pull: 0.465, Chollet, Chalies and Chatard 2000's share at 100 m pace,
   * as the research reads it in their abstract.
   */
  export const PROPULSIVE: number = 0.465;

  /*
   * The crawl's index of coordination, the lag from one arm's propulsion's end
   * to the other's start as a share of the cycle, negated: a novice's catch-up
   * and an elite's near-opposition (-6.07 % and -1.76 % by level, Chollet et
   * al. 2000 as the research reads them), read on the `sequencing` skill axis.
   */
  export const COORDINATION: ICOORDINATION = {
    novice: -0.0607,
    elite: -0.0176,
  };

  /*
   * The crawl's body roll toward a recovering arm, degrees (provisional).
   */
  export const ROLL: number = 45;

  /*
   * The head's turn for a breath, degrees (provisional).
   */
  export const TURN: number = 70;

  /*
   * Mouth clearance at a surface breath, metres (provisional).
   */
  export const CLEAR: number = 0.02;

  export function instants(
    prone: boolean,
    cycles: number,
    period: number,
    lag: number,
  ): IAutoMovieMotionClockInstant[] {
    const instants: IAutoMovieMotionClockInstant[] = [];
    for (let i: number = 0; i < cycles; i++)
      if (prone)
        instants.push(
          { name: `entryRight${i + 1}`, seconds: i * period },
          { name: `entryLeft${i + 1}`, seconds: (i + lag) * period },
          {
            name: `breath${i + 1}`,
            seconds: (i + PULL + (1 - PULL) / 2) * period,
          },
        );
      else instants.push({ name: `cycle${i + 1}`, seconds: i * period });
    return [...instants, { name: "relax", seconds: cycles * period }];
  }

  export function plan(
    context: IAutoMovieMotionHumanActionContext,
    props: IProps,
  ): IAutoMovieMotionHumanActionPlan {
    const { entry, prone, cycles, water, modifiers } = props;
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const period: number = (prone ? CYCLE : 1) * modifiers.tempo;
    const coordination: IAutoMovieMotionHumanVariation.IQuantified | undefined =
      prone
        ? AutoMovieMotionHumanVariation.quantity(context, {
            range: {
              key: "swim.crawl.coordination",
              axis: "sequencing",
              unit: "",
              ...COORDINATION,
              source: {
                type: "cited",
                citation:
                  "Chollet, Chalies and Chatard (2000), 10.1055/s-2000-8855",
              },
            },
          })
        : undefined;
    const lag: number =
      coordination === undefined ? 0 : PROPULSIVE - coordination.value;
    const duration: number = cycles * period;
    // The chosen manner already set the period. The phase holds that duration;
    // cycle cues keep their absolute seconds in the act's named events.
    const phases: IAutoMovieMotionHumanPhases<"surface" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "surface", length: duration, fixed: true, event: false },
        ],
      });
    function phase(s: number, offset: number = 0): number {
      const u: number = s / period + offset;
      return u - Math.floor(u);
    }
    const hipsRest: IAutoMovieVector3 | undefined = prone
      ? body.rest.get("hips")!
      : undefined;
    const forward: IAutoMovieVector3 | undefined = prone
      ? HumanFrame.point(
          { origin: { x: 0, y: 0, z: 0 }, yaw: entry.yaw },
          { x: 0, y: 0, z: 1 },
        )
      : undefined;
    const mouth: number = prone
      ? 0
      : HumanTrunk.region(body, entry, "mouth").point.y - entry.root.y;
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];

    // The root floats: upright with the mouth above the plane, or prone with the hips under it.
    const proneHeading: IAutoMovieQuaternion | undefined = prone
      ? humanPostureHeading({
          ...entry,
          pitch: 90,
        })
      : undefined;
    const hipOffset: IAutoMovieVector3 | undefined = prone
      ? AutoMovieEngineQuaternion.rotateVector(proneHeading!, hipsRest!)
      : undefined;
    const turn:
      | ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle>
      | undefined = prone
      ? AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineQuaternion.rotateVector(proneHeading!, {
            x: 0,
            y: 1,
            z: 0,
          }),
        )
      : undefined;
    // The body's roll about its long axis, a whole-body rotation about the
    // hips: toward the right at the right arm's mid recovery.
    function roll(s: number): number {
      return (
        -ROLL *
        Math.sin(2 * Math.PI * (phase(s) - (PULL + (1 - PULL) / 2) + 0.25))
      );
    }
    function rolled(
      posture: IAutoMovieMotionHumanPosture,
      degrees: number,
      about: IAutoMovieVector3,
    ): IAutoMovieMotionHumanPosture {
      return {
        ...posture,
        rotation: {
          about,
          turn: turn!(degrees),
        },
      };
    }
    function turned(
      joints: IAutoMovieMotionHumanPosture["joints"],
      w: number,
    ): IAutoMovieMotionHumanPosture["joints"] {
      const out: IAutoMovieMotionHumanPosture["joints"] = { ...joints };
      const delta: IAutoMovieMotionHumanJoints.Angles =
        AutoMovieMotionHumanHead.share(2, -TURN * w);
      for (const bone of ["neck", "head"] as const) {
        const at: readonly [number, number, number] = joints[bone] ?? [0, 0, 0];
        const by: readonly [number, number, number] = delta[bone]!;
        out[bone] = [at[0] + by[0], at[1] + by[1], at[2] + by[2]];
      }
      return out;
    }
    // The hips' depth: a chest's half depth, or as shallow as the breathing mouth needs.
    const depth: number = prone
      ? ((): number => {
          const breath: IAutoMovieMotionHumanPosture = {
            ...entry,
            pitch: 90,
            joints: turned(entry.joints, 1),
          };
          const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            breath.root,
            hipOffset!,
          );
          const rise: number =
            HumanTrunk.region(body, rolled(breath, -ROLL, hips), "mouth").point
              .y - hips.y;
          return Math.min(m.chestDepth / 2, rise - CLEAR);
        })()
      : 0;
    primitives.push({
      channels: ["root", "trunk"],
      reads: ["root", "trunk"],
      from: 0,
      to: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        s: number,
      ): IAutoMovieMotionHumanPosture => {
        if (!prone)
          return {
            ...posture,
            root: { ...posture.root, y: water + 0.05 - mouth },
          };
        const pitched: IAutoMovieMotionHumanPosture = {
          ...posture,
          pitch: 90,
        };
        const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          { x: entry.root.x, y: water - depth, z: entry.root.z },
          AutoMovieEngineVector3.scale(forward!, (1.0 * s) / modifiers.tempo),
        );
        return rolled(
          {
            ...pitched,
            root: AutoMovieEngineVector3.subtract(hips, hipOffset!),
          },
          roll(s),
          hips,
        );
      },
    });

    // The legs kick by joint angles with their goals released.
    const kicks: number = prone ? 6 : 2;
    const kickPhase: number = 2 * Math.PI * (kicks / 2);
    const hipFlexion: number = prone ? 0 : 30;
    const kneeFlexion: number = prone ? 15 : 60;
    const ankleFlexion: number = prone ? -40 : 0;
    for (const side of ["left", "right"] as const) {
      const limb: PlanLimb = `${side}Leg`;
      const offset: number = side === "left" ? 0 : 1 / kicks;
      primitives.push({
        channels: [limb],
        reads: [limb],
        from: 0,
        to: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          s: number,
        ): IAutoMovieMotionHumanPosture => {
          const k: number = Math.sin(kickPhase * phase(s, offset));
          const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
            ...posture.limbs,
          };
          delete limbs[limb];
          return {
            ...posture,
            limbs,
            joints: {
              ...posture.joints,
              [`${side}UpperLeg`]: [
                hipFlexion + 15 * k * modifiers.extent,
                0,
                0,
              ],
              [`${side}LowerLeg`]: [kneeFlexion + 15 * Math.max(0, k), 0, 0],
              [`${side}Foot`]: [ankleFlexion, 0, 0],
            },
          };
        },
      });
    }

    if (prone) {
      for (const side of ["right", "left"] as const) {
        const offset: number = side === "right" ? 0 : -lag;
        primitives.push(
          AutoMovieMotionHumanArmPhrase.swing(
            side,
            0,
            duration,
            (
              _: IAutoMovieMotionHumanPosture,
              s: number,
            ): IAutoMovieMotionHumanArmPhrase.ISwing => {
              const u: number = phase(s, offset);
              if (u < PULL) {
                const w: number = u / PULL;
                const sine: number = Math.sin(Math.PI * w);
                return {
                  upper: [
                    45 * sine,
                    180 * (0.5 + 0.5 * Math.cos(Math.PI * w)),
                    0,
                  ],
                  elbow: 40 * sine,
                };
              }
              const w: number = (u - PULL) / (1 - PULL);
              const sine: number = Math.sin(Math.PI * w);
              return {
                upper: [
                  -20 * sine,
                  180 * (0.5 - 0.5 * Math.cos(Math.PI * w)),
                  45 * sine,
                ],
                elbow: 90 * sine,
              };
            },
          ),
        );
      }
      primitives.push(
        AutoMovieMotionHumanJoints.add({
          channels: ["head"],
          from: 0,
          to: duration,
          delta: (s: number): IAutoMovieMotionHumanJoints.Angles => {
            const u: number = phase(s);
            const w: number =
              u < PULL ? 0 : Math.sin((Math.PI * (u - PULL)) / (1 - PULL));
            return AutoMovieMotionHumanHead.share(2, -TURN * w);
          },
        }),
      );
    } else {
      for (const side of ["right", "left"] as const)
        primitives.push(
          AutoMovieMotionHumanArmPhrase.swing(
            side,
            0,
            duration,
            (
              _: IAutoMovieMotionHumanPosture,
              s: number,
            ): IAutoMovieMotionHumanArmPhrase.ISwing => ({
              upper: [30, 45 + 20 * Math.sin(2 * Math.PI * phase(s)), 0],
              elbow: 60,
            }),
          ),
        );
    }
    return AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(
        {
          ...context,
          carrier: undefined,
          entry: { ...context.entry, posture: entry, supports: [] },
        },
        { phases },
      ),
      parts: [
        AutoMovieMotionHumanAuthoring.part({
          primitives,
          events: instants(prone, cycles, period, lag).map(
            (instant: IAutoMovieMotionClockInstant): IAutoMovieMotionEvent => ({
              name: instant.name,
              share: instant.seconds / duration,
            }),
          ),
          ...(coordination === undefined
            ? {}
            : { variations: [coordination.use] }),
        }),
      ],
    });
  }
}

interface IProps {
  entry: IAutoMovieMotionHumanPosture;
  water: number;
  prone: boolean;
  cycles: number;
  modifiers: IAutoMovieMotionManner.IModifiers;
}

type PlanLimb = "leftLeg" | "rightLeg";
type ICOORDINATION = { novice: number; elite: number };
