import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieRandom,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { StandData } from "./StandData";
import { standClearArms } from "./standClearArms";
import { standFeet } from "./standFeet";
import { standRoot } from "./standRoot";
import { standUpright } from "./standUpright";

/*
 * Prepare a quiet standing entry once when its owning action discovers its
 * final duration after a probe. Body, entry, skill, side, sway and support
 * parameters remain unchanged; duration-specific timing and streams do not.
 * Parameter context: The fixed action context; params.seconds is supplied later.
 * Parameter side: The acting side that signs lateral sway.
 * Returns: A stand planner at a positive duration in seconds.
 */
export function prepareStand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide,
): (duration: number) => IAutoMovieMotionHumanActionPlan {
  const yaw: number = context.entry.posture.yaw;
  const trajectory: standFeet.ITrajectory = standFeet(context.body, context.entry, yaw);
  const initial: IAutoMovieVector3 = trajectory.offset(0);
  const upright: IAutoMovieMotionHumanStandUpright.IAlignment = standUpright.of(
    context.body,
  );
  const middle: IAutoMovieVector3 = standRoot(
    context.body,
    trajectory.flat,
    yaw,
    StandData.DROP,
  );
  const from: IAutoMovieVector3 = context.entry.posture.root;
  // The arms hang relaxed beside the thighs of the stance settled on the
  // entry's feet, which may stand wider or staggered than the quiet stance;
  // while the stance settles, a hand the moving thighs meet is let out at
  // the shoulder (`HumanArmSwing`), as a gait's swinging arm is.
  const aligned: IAutoMovieMotionHumanPosture["joints"] = {
    ...standClearArms(context.body, [
      trajectory.write(
        {
          root: middle,
          yaw,
          pitch: 0,
          roll: 0,
          joints: upright.joints,
          limbs: {},
        },
        1,
      ),
    ]),
    ...upright.joints,
  };
  const sway: number =
    context.params.sway ?? StandData.SWAY * HumanSkill.sway(context.skill);
  HumanBound.least("sway", sway, 0, "m");

  const left: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, "leftFoot");
  const right: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, "rightFoot");
  const inherited: string | undefined =
    context.entry.feet.left.planted &&
    context.entry.feet.right.planted &&
    left.kind === "prop" &&
    right.kind === "prop" &&
    left.subject === right.subject
      ? left.subject
      : undefined;
  const on: IAutoMovieMotionHumanStand.IParams["on"] =
    context.params.on ??
    (inherited === undefined ? undefined : { prop: inherited });
  function carried(
    seconds: number,
  ): IAutoMovieMotionHumanSupportCarry.ICarry | undefined {
    return on === undefined
      ? undefined
      : HumanSupportCarry.of(
          (t: number): IAutoMovieRigidTransform =>
            context.prop(on.prop).frame(t),
          context.start,
          context.start + seconds,
        );
  }

  return (duration: number): IAutoMovieMotionHumanActionPlan => {
    HumanBound.above("hold", duration, 0, "s");
    const settle: number = Math.min(StandData.SETTLE, duration);
    // With neither foot planted the stance lands its feet on the floor. A
    // quintic settle peaks at 10 / sqrt(3) times its drop over the squared
    // settle time, so a drop it would pull down faster than gravity invents
    // a floor the body is not standing on.
    const drop: number = from.y - middle.y;
    if (
      !context.entry.feet.left.planted &&
      !context.entry.feet.right.planted &&
      ((10 / Math.sqrt(3)) * drop) / (settle * settle) >
        AutoMovieEngineGravity.STANDARD
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: drop,
        reason: `the entry is ${drop.toFixed(2)} m above the floor with no foot planted, so a stand has nothing to land on`,
        fix: "end the preceding action on the floor, for example a wireFlight to standing height or a wireArrest",
      });
    const sx: IAutoMovieRandom = context.random("swayX");
    const sz: IAutoMovieRandom = context.random("swayZ");
    const noiseX: ReturnType<
      typeof AutoMovieEngineMotionSampling.seededSmoothNoisePrepare
    > = AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
      sx,
      duration,
      StandData.SWAY_FREQUENCY,
    );
    const noiseZ: ReturnType<
      typeof AutoMovieEngineMotionSampling.seededSmoothNoisePrepare
    > = AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
      sz,
      duration,
      StandData.SWAY_FREQUENCY,
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...aligned };
    function write(seconds: number): IAutoMovieMotionHumanPosture {
      const t: number = Math.min(duration, Math.max(0, seconds));
      const s: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        t / settle,
      );
      const u: number = t / duration;
      const feet: standFeet.ISample = trajectory.sample(s);
      const offset: IAutoMovieVector3 = feet.offset;

      // Sign lateral sway in the acting side's frame, as the standing law does.
      const swayed: IAutoMovieVector3 = HumanFrame.point(
        { origin: { x: 0, y: 0, z: 0 }, yaw },
        {
          x: (side === "left" ? -1 : 1) * sway * Math.SQRT2 * noiseX(u),
          y: 0,
          z: sway * Math.SQRT2 * noiseZ(u),
        },
      );
      const root: IAutoMovieVector3 = {
        x:
          from.x +
          (middle.x - from.x) * s +
          offset.x -
          initial.x * (1 - s) +
          swayed.x,
        y: from.y + (middle.y - from.y) * s + offset.y - initial.y * (1 - s),
        z:
          from.z +
          (middle.z - from.z) * s +
          offset.z -
          initial.z * (1 - s) +
          swayed.z,
      };
      const carry: IAutoMovieMotionHumanSupportCarry.ICarry | undefined =
        carried(t);
      return feet.write(
        {
          root: carry?.point(root) ?? root,
          yaw: yaw + (carry?.yaw ?? 0),
          pitch: 0,
          roll: 0,
          joints,
          limbs: {},
        },
        carry,
      );
    }
    let arms: ReturnType<typeof HumanArmSwing.trajectory> | undefined;
    const plan: IAutoMovieMotionHumanActionPlan = {
      duration,
      events: [{ name: "settled", share: settle / duration }],

      // Once settled, without sway or a moving support, every term below is
      // constant: the trajectory is at its end and the sway is zero.
      ...(sway === 0 && on === undefined && settle < duration
        ? { still: [settle, duration] as const }
        : {}),
      contacts: (["leftFoot", "rightFoot"] as const).map(
        (part: PrepareStandPart): IAutoMovieMotionHumanContactWindow => ({
          part,
          kind: "plant",
          from: 0,
          to: 1,
          support:
            on === undefined
              ? { ...(part === "leftFoot" ? left : right) }
              : { kind: "prop", subject: on.prop },
        }),
      ),
      ...(on !== undefined
        ? {}
        : {
            prepare: (): void => {
              arms ??= HumanArmSwing.trajectory(
                context.body,
                0,
                settle,
                write,
                SIDES,
              );
            },
          }),
      posture: (
        seconds,
        channels,
        resolution,
        projection,
      ): IAutoMovieMotionHumanPosture => {
        const written: IAutoMovieMotionHumanPosture = write(seconds);
        if (
          seconds >= settle ||
          (channels !== undefined &&
            !channels.includes("leftArm") &&
            !channels.includes("rightArm"))
        )
          return written;
        return HumanArmSwing(
          context.body,
          written,
          SIDES,
          resolution,
          projection,
          undefined,
          undefined,
          arms?.(seconds),
        );
      },
    };
    // This reader writes arm joints and planted leg goals for its whole span.
    if (on === undefined && left.kind === "ground" && right.kind === "ground")
      HumanPreparedPlayback.groundedStand(plan, context.body);
    return plan;
  };
}

/*
 * The alternatives of `PrepareStandPart`'s site.
 */
type PrepareStandPart = "leftFoot" | "rightFoot";

/*
 * Both arms, which a settling stand keeps clear of its moving thighs.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
