import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_TOES } from "../../posture/internal/HUMAN_BONES_TOES";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { standPosture } from "./stand";
import type { ISupportContactForm } from "./supportContact";

/*
 * Prepare contact forms for one unchanged body operation. Foot normals come
 * from the original quiet stance at the first requested foot normal; only the
 * two resulting local vectors survive that measurement.
 * Parameter body: The unchanged body, canonical rig and anatomical surfaces.
 * Parameter normals: Whether the consumer needs target normals; false only for
 * point observations.
 * Returns: Contact forms with the original normal fields by default, or their
 * point-only geometry when normals is false.
 */
export function prepareSupportContactForm(
  body: IAutoMovieMotionHumanBody,
  normals: boolean = true,
): (
  contact: IAutoMovieMotionHumanSupport.IContact,
  aimed: IAutoMovieVector3 | null,
) => ISupportContactForm {
  // The quiet stance's toe frames, read once here when normals are wanted,
  // keeping only world down in each toe's local rotation. A canonical rig
  // may omit a toe bone, which then has no normal.
  const feet: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
  if (normals) {
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(body, standPosture(body, { x: 0, y: 0, z: 0 }, 0))
        .pose,
      HUMAN_BONES_TOES,
    );
    for (const side of ["left", "right"] as const)
      if (bones[AutoMovieEngineBoneIndex[`${side}Toes`]] !== undefined)
        feet[side] = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(
            bones[AutoMovieEngineBoneIndex[`${side}Toes`]]!.worldRotation,
          ),
          { x: 0, y: -1, z: 0 },
        );
  }

  /*
   * A toe's prepared local down.
   */
  function toeNormal(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return { ...feet[side]! };
  }
  return (
    c: IAutoMovieMotionHumanSupport.IContact,
    aimed: IAutoMovieVector3 | null,
  ): ISupportContactForm => {
    const side: AutoMovieHumanSide = c.part.startsWith("left")
      ? "left"
      : "right";
    const point: IAutoMovieVector3 = aimed ?? { x: 0, y: 0, z: 0 };
    const floor: boolean = supportContactOnFloor(point);
    const axes: readonly ("x" | "y" | "z")[] =
      aimed === null ? [] : floor ? ["x", "z"] : ["x", "y", "z"];
    const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
    if (c.part.endsWith("Foot")) {
      const target: IAutoMovieMotionHumanSupport.IContact["target"] = c.target;
      const outward: IAutoMovieVector3 | undefined =
        target !== "on" && target?.kind === "point" && target.frame === "world"
          ? target.normal
          : undefined;
      return {
        target: {
          bone: `${side}Toes`,
          goal: point,
          axes,
          ...(normals
            ? {
                normal: {
                  local: toeNormal(side),
                  world:
                    outward === undefined
                      ? down
                      : AutoMovieEngineVector3.scale(
                          AutoMovieEngineVector3.normalize(outward),
                          -1,
                        ),
                },
              }
            : {}),
        },
        ...(floor ? { bearing: new RegExp(`^${side}(Foot|Toes)$`) } : {}),
      };
    }

    const trunk: boolean =
      c.part === "seat" || c.part === "back" || c.part === "front";
    if (trunk || c.part.endsWith("Knee")) {
      if (floor)
        return {
          target: {
            bone: trunk ? "hips" : `${side}LowerLeg`,
            goal: point,
            axes,
          },
          bearing: trunk
            ? c.part === "seat"
              ? /^(hips|leftUpperLeg|rightUpperLeg)$/
              : /^(hips|spine|chest)$/
            : new RegExp(`^${side}LowerLeg$`),
        };
      const region: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
        body.surfaces.regions[
          c.part === "seat"
            ? "seat"
            : c.part === "back"
              ? "upperBack"
              : c.part === "front"
                ? "abdomen"
                : side === "left"
                  ? "kneeLeft"
                  : "kneeRight"
        ];
      return {
        target: {
          bone: region.bone,
          point: region.point,
          goal: point,
          axes,
          ...(normals ? { normal: { local: region.normal, world: down } } : {}),
        },
      };
    }
    // A palm-to-palm clasp fixes the exposed palm surface on both bodies.
    const clasp: boolean =
      c.target !== "on" &&
      c.target?.kind === "person" &&
      (c.target.region === "palmLeft" || c.target.region === "palmRight");
    const surface: IAutoMovieMotionHumanHand.IFrame | undefined =
      !floor || (normals && c.kind === "bear")
        ? HumanHand.offset(
            body,
            side,
            c.kind === "grip" && !clasp ? "grip" : "palm",
          )
        : undefined;
    return {
      target: {
        bone: `${side}Hand`,
        ...(floor ? {} : { point: surface!.point }),
        goal: point,
        axes,
        ...(normals && c.kind === "bear"
          ? { normal: { local: surface!.normal, world: down } }
          : {}),
        // A grip that states its turn holds the hand at it.
        ...(c.kind === "grip" && c.rotation !== undefined
          ? { rotation: c.rotation }
          : {}),
      },
      ...(floor
        ? {
            bearing: new RegExp(
              `^${side}(Hand|Thumb|Index|Middle|Ring|Little)`,
            ),
          }
        : {}),
    };
  };
}
