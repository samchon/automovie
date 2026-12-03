import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDisarm,
  IAutoMovieMotionHumanHostageHold,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMeeting } from "../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanStep } from "../authoring/AutoMovieMotionHumanStep";

/**
 * Hostage action templates: a weapon taken from a partner and given up, and a
 * hostage held from behind and walked backward. Each prepares its motion once
 * as data; its descriptor is its row in `AutoMovieMotionHumanHostageTable`.
 */
export namespace AutoMovieMotionHumanHostage {
  /**
   * Take a knife or a handgun from a resisting partner.
   *
   * The taking hand closes on the armed wrist at `gripped`, and the other on
   * the armed forearm (a knife) or the pistol's `slide` site (a handgun). Both
   * hold through the lever; at `taken` the taking hand seizes the weapon and
   * keeps it, and the other lets go. Place it before the partner's
   * `yieldWeapon`, which reads it by its anchor. The approach is timed by
   * Fitts's law over the distance to the wrist; the lever keeps its seconds.
   *
   * Events: `gripped`, `taken` (decisive).
   *
   * The staging follows the Society of American Fight Directors
   * (https://www.safd.org/): a rehearsed prop transfer.
   *
   * @param context The occurrence, with the partner, weapon and kind bound.
   * @returns The prepared disarm.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanGrip.on` for a wrist, forearm or slide out of reach,
   *   and of `AutoMovieMotionHumanCustody.seize`: `participant` (axis `from`)
   *   when the partner does not hold the weapon. `parameter` (axis
   *   `phases[1].length`) for a negative `lever`.
   * @mechanics delegated
   */
  export function disarm(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { partner, prop, kind, armed, hand, lever } = context.params;
    const side: AutoMovieHumanSide = hand ?? "right";
    const wrist: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: partner,
      site: armed === "left" ? "wristLeft" : "wristRight",
    };
    const other: IAutoMovieMotionFrameTargetSite =
      kind === "handgun"
        ? { type: "site", entity: prop, site: "slide" }
        : {
            type: "site",
            entity: partner,
            site: armed === "left" ? "forearmLeft" : "forearmRight",
          };
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "gripped" | "taken" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: {
            type: "transport",
            reach: AutoMovieMotionHumanFrame.prepareDistance(context, {
              from: { type: "link", link: `${side}Hand` },
              to: wrist,
            })(0),
          },
          event: false,
        },
        { name: "gripped", length: lever ?? 0.5, fixed: true },
        { name: "taken", length: 0.4 },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      // Once the weapon is taken, the defender may leave for anything.
      interrupts: {
        any: [
          { window: { start: "taken", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGrip.on(context, {
          phases,
          side,
          target: wrist,
          time: "gripped",
          release: "taken",
        }),
        AutoMovieMotionHumanGrip.on(context, {
          phases,
          side: side === "left" ? "right" : "left",
          target: other,
          time: "gripped",
          release: "taken",
          back: "end",
        }),
        AutoMovieMotionHumanCustody.seize(context, {
          phases,
          prop,
          from: partner,
          hand: side,
          time: "taken",
        }),
      ],
      decisive: "taken",
    });
  }

  /**
   * Be disarmed: the armed forearm turns with the defender's lever, and the
   * hand opens as the defender takes the weapon.
   *
   * The instants are the defender's own, read once from its `disarm` by its
   * anchor, so the weapon has one owner throughout. The rest of the body keeps
   * its entry. The forearm's 70 degrees of twist are authored, from no study.
   *
   * Events: `gripped`, `released` (decisive).
   *
   * @param context The occurrence, with the defender, its disarm and the
   *   weapon bound.
   * @returns The prepared yield.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanMeeting.wait`: `participant` (axis `partner`) when
   *   `of` is not a disarm; and of `AutoMovieMotionHumanCustody.cede`:
   *   `affordance` (axis `prop`) when no hand holds the weapon. `parameter`
   *   (axis `phases[0].length`) when this starts after the defender's grip.
   * @mechanics delegated
   */
  export function yieldWeapon(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IYield>,
  ): IAutoMovieMotionHumanPrepared {
    const { partner, of, prop, armed } = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "waiting" | "gripped" | "opening" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "waiting",
          length: {
            type: "at",
            time: AutoMovieMotionHumanMeeting.wait(context, {
              partner: of,
              event: "gripped",
              delay: 0,
            }),
          },
          still: true,
          event: false,
        },
        {
          name: "gripped",
          length: {
            type: "at",
            time: AutoMovieMotionHumanMeeting.wait(context, {
              partner: of,
              event: "taken",
              delay: 0,
            }),
          },
        },
        { name: "opening", length: 0.4, event: false },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {},
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanPose.add(context, {
          phases,
          start: "gripped",
          end: "end",
          angles:
            armed === "left"
              ? { leftLowerArm: [0, 0, 70] }
              : { rightLowerArm: [0, 0, -70] },
        }),
        AutoMovieMotionHumanCustody.cede(context, {
          phases,
          prop,
          to: partner,
          time: "opening",
        }),
      ],
      decisive: "released",
    });
  }

  /**
   * Hold a hostage from behind, with or without a weapon presented, and walk
   * backward with them.
   *
   * The free forearm lies across the hostage's chest or neck and a held
   * weapon's point is brought to a region by `held`; both stay there to
   * `loosed`, and the arms are back at `end`. With `back` the holder
   * backpedals that far over the hold. Place it before the hostage's `held`.
   *
   * Events: `held` (decisive), `loosed`, and the walk's steps.
   *
   * @param context The occurrence, with the hostage, arm, weapon and walk
   *   bound.
   * @returns The prepared hold.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanMeeting.link` and `AutoMovieMotionHumanReach.arm`
   *   for a hostage out of reach: stand nearer. Each refusal of
   *   `AutoMovieMotionHumanStep.locomote`: `parameter` (axis `to`) when the
   *   walk does not fit `duration`: lengthen it.
   * @mechanics delegated
   */
  export function hold(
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

  /**
   * Be the hostage of a hold: keep the posture and step with the holder until
   * let go.
   *
   * The body keeps the offset it had to the holder's root as the hold closes,
   * its feet stepping the same way. The instants are the holder's own, read
   * once from its `hold` by its anchor.
   *
   * Events: `held` (decisive), `loosed`.
   *
   * @param context The occurrence, with the holder and its hold bound.
   * @returns The prepared hostage.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanMeeting.wait`: `participant` (axis `partner`) when
   *   `of` is not a hold; and of `AutoMovieMotionHumanStep.follow`. `parameter`
   *   (axis `phases[0].length`) when this starts after the hold closes.
   * @mechanics delegated
   */
  export function held(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IHeld>,
  ): IAutoMovieMotionHumanPrepared {
    const { partner, of } = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "waiting" | "held" | "loosed" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "waiting",
          length: {
            type: "at",
            time: AutoMovieMotionHumanMeeting.wait(context, {
              partner: of,
              event: "held",
              delay: 0,
            }),
          },
          still: true,
          event: false,
        },
        {
          name: "held",
          length: {
            type: "at",
            time: AutoMovieMotionHumanMeeting.wait(context, {
              partner: of,
              event: "loosed",
              delay: 0,
            }),
          },
        },
        { name: "loosed", length: 0.5 },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {},
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanStep.follow(context, {
          phases,
          partner,
          start: "held",
          end: "loosed",
        }),
      ],
      decisive: "held",
    });
  }
}
