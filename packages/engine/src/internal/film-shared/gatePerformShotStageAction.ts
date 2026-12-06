import {
  IAutoMovieActionCall,
  IAutoMovieCameraAction,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
  type IAutoMovieClassifyLocomoteGroundDisplacement,
  type IAutoMovieEnginePerformShotActionPlan,
  type IAutoMovieEnginePerformShotGateContext,
  type IAutoMovieViolationAppendShotGateSink,
} from "@automovie/interface";

import { AutoMovieEngineShot } from "../../film/AutoMovieEngineShot";
import { AutoMovieEnginePositionalTargetShape } from "../../perform/AutoMovieEnginePositionalTargetShape";
import { refuseUnbendableArm } from "../performance-gates/refuseUnbendableArm";
import { describeInvalidValue } from "../validation-diagnostics/describeInvalidValue";
import { classifyMotionLocomoteGroundDisplacement } from "../motion-trajectory/root-motion/classifyMotionLocomoteGroundDisplacement";

export function gatePerformShotStageAction(
  context: IAutoMovieEnginePerformShotGateContext,
  plan: IAutoMovieEnginePerformShotActionPlan,
  action: Exclude<IAutoMovieActionCall, IAutoMovieCameraAction>,
  actors: readonly string[],
  index: number,
): void {
  const path: string = `${context.base}[${index}]`;
  const out: IAutoMovieViolationAppendShotGateSink = context.out;
  switch (action.verb) {
    case "locomote": {
      if (context.gaits !== undefined)
        for (const actor of actors) {
          const available: readonly string[] | undefined = context.gaits(
            actor,
          );
          if (available !== undefined && !available.includes(action.gait))
            out.push(
              "type",
              `${path}.gait`,
              `locomote gait "${describeInvalidValue(action.gait)}" is not one of actor "${describeInvalidValue(actor)}"'s gaits (${
                available.length === 0 ? "none supplied" : available.join(", ")
              })`,
              action.gait,
            );
        }
      const relative: boolean =
        action.to.kind === "direction" || action.to.kind === "offscreen";
      if (relative) return;
      const destination: IAutoMovieVector3 | null = AutoMovieEngineShot.resolvePerformShotTarget(
        context,
        {
          target: action.to,
          path: `${path}.to`,
          label: "locomote target",
          subject: "a locomote destination",
          seconds: action.start,
          formationsFramed: false,
        },
      );
      if (destination === null) return;
      for (const actor of actors) {
        if (!context.nodeIds.has(actor)) continue;
        const origin: IAutoMovieVector3 = context.nodePositions.get(actor)!;
        const displacement: IAutoMovieClassifyLocomoteGroundDisplacement.IResult =
          classifyMotionLocomoteGroundDisplacement({
            x: destination.x - origin.x,
            y: destination.y - origin.y,
            z: destination.z - origin.z,
          });
        if (displacement.verticalOnly)
          out.push(
            "range",
            `${path}.to`,
            `actor "${describeInvalidValue(actor)}" cannot locomote to a vertical-only destination (${Math.abs(destination.y - origin.y)} m height change with ${displacement.groundDistance} m XZ travel); choose a walkable ground point with horizontal travel or use another action verb`,
            action.to,
          );
      }
      return;
    }
    case "launch": {
      if (action.speed <= 0)
        out.push(
          "range",
          `${path}.speed`,
          `a launch speed must be > 0 m/s, but was ${describeInvalidValue(action.speed)}`,
          action.speed,
        );
      if (
        action.onHit !== undefined &&
        (action.onHit.force < 0 || action.onHit.force > 1)
      )
        out.push(
          "range",
          `${path}.onHit.force`,
          `reaction force must be within [0, 1], but was ${describeInvalidValue(action.onHit.force)}`,
          action.onHit.force,
        );
      const target: IAutoMovieVector3 | null = AutoMovieEngineShot.resolvePerformShotTarget(
        context,
        {
          target: action.at,
          path: `${path}.at`,
          label: "launch target",
          subject: "a launch target",
          seconds: 0,
          formationsFramed: false,
        },
      );
      const aimNode: string | null =
        action.at.kind === "node" || action.at.kind === "bone"
          ? action.at.node
          : null;
      // A recoil needs an identified struck actor, never a guessed group member.
      if (action.onHit !== undefined && aimNode === null)
        out.push(
          "type",
          `${path}.at`,
          "a launch's onHit requires a node or bone target identifying one staged scene node to recoil; a point or group identifies no struck actor; drop onHit or name the struck actor",
          action.at,
        );
      // A camera is a place to aim at, never a performer, but `onHit` injects
      // a recoil naming the struck id past the actor gate above.
      if (
        action.onHit !== undefined &&
        aimNode !== null &&
        context.cameraIds.has(aimNode)
      )
        out.push(
          "type",
          `${path}.at`,
          `a launch's onHit recoils the id it strikes, but "${aimNode}" is a camera, and a camera performs nothing but frame; drop onHit to shoot at the lens, or aim at a staged scene node`,
          action.at,
        );
      const stagedProjectile: boolean = context.nodeIds.has(
        action.projectile,
      );
      if (!stagedProjectile)
        out.push(
          "type",
          `${path}.projectile`,
          `a launch's projectile "${describeInvalidValue(action.projectile)}" must be a staged scene node`,
          action.projectile,
        );
      if (actors.includes(action.projectile))
        out.push(
          "type",
          `${path}.projectile`,
          `a launch's projectile "${describeInvalidValue(action.projectile)}" cannot also be a launching actor`,
          action.projectile,
        );
      if (action.at.kind === "node" && action.at.node === action.projectile)
        out.push(
          "type",
          `${path}.at`,
          `a launch's projectile "${describeInvalidValue(action.projectile)}" cannot target itself`,
          action.at,
        );
      if (stagedProjectile && target !== null)
        plan.launches.push({
          action,
          index,
          origin: context.nodePositions.get(action.projectile)!,
          target,
          targetNode: aimNode,
        });
      return;
    }
    case "enact":
      out.nonEmpty(`${path}.clip`, action.clip, "enact clip id");
      return;
    case "react":
      if (action.force < 0 || action.force > 1)
        out.push(
          "range",
          `${path}.force`,
          `reaction force must be within [0, 1], but was ${describeInvalidValue(action.force)}`,
          action.force,
        );
      AutoMovieEngineShot.resolvePerformShotTarget(context, {
        target: action.from,
        path: `${path}.from`,
        label: "react source",
        subject: "a react source",
        seconds: 0,
        formationsFramed: false,
      });
      return;
    case "emote":
      if (action.intensity < 0 || action.intensity > 1)
        out.push(
          "range",
          `${path}.intensity`,
          `emote intensity must be within [0, 1], but was ${describeInvalidValue(action.intensity)}`,
          action.intensity,
        );
      return;
    case "lookAt":
      AutoMovieEngineShot.resolvePerformShotTarget(context, {
        target: action.to,
        path: `${path}.to`,
        label: "lookAt target",
        subject: "a lookAt target",
        seconds: 0,
        formationsFramed: false,
      });
      return;
    case "reach":
      AutoMovieEngineShot.resolvePerformShotTarget(context, {
        target: action.to,
        path: `${path}.to`,
        label: "reach target",
        subject: "a reach target",
        seconds: 0,
        formationsFramed: false,
      });
      refuseUnbendableArm(context, action.hand, `${path}.hand`, actors);
      return;
    case "gesture":
      if (action.kind !== "point" && action.kind !== "strike") return;
      refuseUnbendableArm(context, "right", `${path}.kind`, actors);
      if (action.at !== undefined)
        AutoMovieEngineShot.resolvePerformShotTarget(context, {
          target: action.at,
          path: `${path}.at`,
          label: `${action.kind} gesture target`,
          subject: `a ${action.kind} gesture target`,
          seconds: 0,
          formationsFramed: false,
        });
      else
        out.push(
          "type",
          `${path}.at`,
          `a ${action.kind} gesture target must resolve to a point (${AutoMovieEnginePositionalTargetShape}), but none was given`,
          action.at,
        );
      return;
    case "attachTo": {
      const before: number = out.items.length;
      if (action.offset !== undefined) {
        const at: string = `${path}.offset`;
        const label: string = "attachment offset";
        out.unitQuaternion(
          `${at}.rotation`,
          action.offset.rotation,
          `${label} rotation`,
        );
      }
      for (const child of actors)
        if (child === action.parent)
          out.push(
            "type",
            `${path}.actor`,
            `an attachTo child "${describeInvalidValue(child)}" cannot attach to itself`,
            child,
          );
      if (!context.nodeIds.has(action.parent)) {
        out.push(
          "type",
          `${path}.parent`,
          `an attachTo parent "${describeInvalidValue(action.parent)}" must be a staged scene node`,
          action.parent,
        );
        return;
      }
      const rig: IAutoMovieSkeleton | null = context.skeleton(action.parent);
      if (rig === null)
        out.push(
          "type",
          `${path}.parent`,
          `an attachTo parent "${describeInvalidValue(action.parent)}" must have a rig to attach a bone of`,
          action.parent,
        );
      else if (
        !rig.bones.some(
          (bone: IAutoMovieSkeleton["bones"][number]): boolean =>
            bone.bone === action.bone,
        )
      )
        out.push(
          "type",
          `${path}.bone`,
          `bone "${describeInvalidValue(action.bone)}" is not on ${describeInvalidValue(action.parent)}'s skeleton`,
          action.bone,
        );
      else if (out.items.length === before)
        plan.attachments.push({ action, index });
      return;
    }
    case "hold":
      return;
  }
}
