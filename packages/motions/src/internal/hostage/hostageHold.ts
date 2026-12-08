import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHostageHold,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { walkOrigin } from "../step-authoring/prepare-step-locomotion/walkOrigin";

/**
 * Hold a hostage from behind, with or without a weapon presented, and walk
 * backward with them.
 */
export function hostageHold(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IParams>,
): IAutoMovieMotionHumanPrepared {
  const { partner, arm, weapon, back, speed, duration } = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "reach" | "held" | "loosed" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "reach",
        length: {
          type: "transport",
          reach: AutoMovieMotionHumanFrame.prepareDistance(context, {
            from: {
              type: "link",
              link: weapon?.hand === "left" ? "rightHand" : "leftHand",
            },
            to: { type: "site", entity: partner, site: "sternum" },
          })(0),
        },
        event: false,
      },
      { name: "held", length: duration ?? 3, still: true, fixed: true },
      { name: "loosed", length: 0.5 },
    ],
  });
  const base =
    back === undefined || back === 0
      ? AutoMovieMotionHumanBase.entered(context, { phases })
      : AutoMovieMotionHumanStep.locomote(context, {
          phases,
          mode: "backpedal",
          path: [
            AutoMovieEngineVector3.add(
              walkOrigin(context.entry),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.fromHeading(context.entry.posture.yaw),
                -back,
              ),
            ),
          ],
          ...(speed !== undefined ? { speed } : {}),
          start: "held",
          end: "loosed",
        });
  const readPartner = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "root", entity: partner },
  });
  const partnerMoves: boolean =
    back !== undefined &&
    back !== 0 &&
    AutoMovieEngineVector3.distance(
      readPartner(phases.time("held")).position,
      readPartner(phases.time("loosed")).position,
    ) > 1e-6;
  const tracking =
    partnerMoves
      ? { beneath: base, keep: { subjects: [] as const } }
      : back !== undefined && back !== 0
        ? { keep: { subjects: [] as const } }
        : {};
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    // Once the arms let go, the holder may leave for anything.
    interrupts: {
      any: [
        { window: { start: "loosed", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    phases,
    base,
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        ...tracking,
        side: weapon?.hand === "left" ? "right" : "left",
        stages: [
          {
            type: "goal",
            goal: {
              effector: {
                type: "hand",
                side: weapon?.hand === "left" ? "right" : "left",
                surface: "palm",
              },
              target: {
                type: "site",
                entity: partner,
                site: arm === "neck" ? "throat" : "sternum",
              },
              offset: {
                position: { x: 0, y: 0, z: 0 },
                rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
                  x: 0,
                  y: 1,
                  z: 0,
                })(weapon?.hand === "left" ? -90 : 90),
              },
              track: "live",
            },
            start: "held",
            end: "loosed",
          },
        ],
        back: "end",
      }),
      ...(weapon === undefined
        ? []
        : [
            AutoMovieMotionHumanCustody.carry(context, {
              phases,
              prop: weapon.prop,
              sides: [weapon.hand ?? "right"],
              start: "start",
              end: "end",
            }),
            AutoMovieMotionHumanReach.arm(context, {
              phases,
              ...tracking,
              side: weapon.hand ?? "right",
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: {
                      type: "held",
                      prop: weapon.prop,
                      site: weapon.point,
                    },
                    target: {
                      type: "site",
                      entity: partner,
                      site: weapon.region ?? "templeRight",
                    },
                    track: "live",
                  },
                  start: "held",
                  end: "loosed",
                },
              ],
              back: "end",
            }),
          ]),
    ],
    decisive: "held",
  });
}
