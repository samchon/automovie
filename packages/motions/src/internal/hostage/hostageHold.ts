import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanHostageHold, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";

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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    // Once the arms let go, the holder may leave for anything.
    interrupts: {
      any: [
        { window: { start: "loosed", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    phases,
    base:
      back === undefined || back === 0
        ? AutoMovieMotionHumanBase.entered(context, { phases })
        : AutoMovieMotionHumanStep.locomote(context, {
            phases,
            mode: "backpedal",
            path: [
              AutoMovieMotionHumanFrame.prepareAt(context, {
                target: {
                  type: "offset",
                  of: { type: "root" },
                  transform: {
                    position: { x: 0, y: 0, z: -back },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
              })(0).position,
            ],
            ...(speed !== undefined ? { speed } : {}),
            start: "held",
            end: "loosed",
          }),
    parts: [
      AutoMovieMotionHumanMeeting.link(context, {
        phases,
        partner,
        holds: [
          {
            effector: {
              type: "forearm",
              side: weapon?.hand === "left" ? "right" : "left",
            },
            on: {
              type: "site",
              entity: partner,
              site: arm === "neck" ? "throat" : "sternum",
            },
            kind: "bear",
          },
        ],
        role: "lead",
        start: "held",
        end: "loosed",
      }),
      ...(weapon === undefined
        ? []
        : [
            AutoMovieMotionHumanReach.arm(context, {
              phases,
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
