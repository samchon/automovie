import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_TOES } from "../../posture/internal/HUMAN_BONES_TOES";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { prepareStandPosture } from "./prepareStandPosture";
import type { ISupportContactForm } from "./ISupportContactForm";
import type { SupportContactForm } from "./SupportContactForm";

/*
 * Prepare contact forms for one unchanged body operation. Foot normals come
 * from the original quiet stance at the first requested foot normal; only the
 * two resulting local vectors survive that measurement.
 * Parameter body: The unchanged body, canonical rig and anatomical surfaces.
 * Parameter normals: Whether the consumer needs target normals; false only for
 * point observations.
 * Parameter heelOutward: The stationary heel contact's material normal.
 * Returns: Contact forms with the original normal fields by default, or their
 * point-only geometry when normals is false, by the contact and then by where
 * it is aimed.
 */
export function prepareSupportContactForm(
  body: IAutoMovieMotionHumanBody,
  normals: boolean = true,
  heelOutward?: IAutoMovieVector3,
): SupportContactForm {
  // The quiet stance's toe frames, read once here when normals are wanted,
  // keeping only world down in each toe's local rotation. A canonical rig
  // may omit a toe bone, which then has no normal.
  const bones: IAutoMovieResolvedBones = normals
    ? preparePoseBones(
        body,
        HUMAN_BONES_TOES,
      )(
        prepareResolveHumanPosture(body)(
          prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0),
        ).pose,
      )
    : [];
  const left: ISide = {
    toes: "leftToes",
    toe: toeDown(bones[AutoMovieEngineBoneIndex.leftToes]),
    heel: body.surfaces.sockets.heelLeft,
    foot: /^left(Foot|Toes)$/,
    shin: "leftLowerLeg",
    shinBearing: /^leftLowerLeg$/,
    knee: body.surfaces.regions.kneeLeft,
    hand: "leftHand",
    handBearing: /^left(Hand|Thumb|Index|Middle|Ring|Little)/,
  };
  const right: ISide = {
    toes: "rightToes",
    toe: toeDown(bones[AutoMovieEngineBoneIndex.rightToes]),
    heel: body.surfaces.sockets.heelRight,
    foot: /^right(Foot|Toes)$/,
    shin: "rightLowerLeg",
    shinBearing: /^rightLowerLeg$/,
    knee: body.surfaces.regions.kneeRight,
    hand: "rightHand",
    handBearing: /^right(Hand|Thumb|Index|Middle|Ring|Little)/,
  };
  return (c: IAutoMovieMotionHumanSupport.IContact) => {
    const side: ISide = c.part.startsWith("left") ? left : right;
    const form: (aimed: IAimed) => ISupportContactForm = c.part.endsWith("Foot")
      ? c.socket === "heel"
        ? prepareHeel(side.heel, normals ? heelOutward : undefined)
        : prepareFoot(side, c, normals)
      : c.part === "seat"
        ? prepareTrunk(
            body.surfaces.regions.seat,
            /^(hips|leftUpperLeg|rightUpperLeg)$/,
            normals,
          )
        : c.part === "back"
          ? prepareTrunk(
              body.surfaces.regions.upperBack,
              /^(hips|spine|chest)$/,
              normals,
            )
          : c.part === "front"
            ? prepareTrunk(
                body.surfaces.regions.abdomen,
                /^(hips|spine|chest)$/,
                normals,
              )
            : c.part.endsWith("Knee")
              ? prepareBone(
                  side.shin,
                  side.knee,
                  side.shinBearing,
                  normals,
                )
              : prepareHand(body, side, c, normals);
    return (aimed) => {
      const point: IAutoMovieVector3 = aimed ?? { x: 0, y: 0, z: 0 };
      const floor: boolean = supportContactOnFloor(point);
      return form({
        point,
        floor,
        axes: aimed === null ? [] : floor ? ["x", "z"] : ["x", "y", "z"],
      });
    };
  };
}

/*
 * Where a contact is aimed: its point, whether that lies on the floor, and the
 * axes the point constrains.
 */
interface IAimed {
  point: IAutoMovieVector3;
  floor: boolean;
  axes: readonly ("x" | "y" | "z")[];
}

/*
 * One side's bones, bearing parts and prepared toe normal.
 */
interface ISide {
  toes: AutoMovieHumanoidBone;
  toe: IAutoMovieVector3 | undefined;
  heel: Region;
  foot: RegExp;
  shin: AutoMovieHumanoidBone;
  shinBearing: RegExp;
  knee: Region;
  hand: "leftHand" | "rightHand";
  handBearing: RegExp;
}

type Region = IAutoMovieMotionHumanBody["surfaces"]["regions"]["seat"];

/*
 * World down in a toe's local rotation; none for a rig without the toe.
 */
function toeDown(
  bone: IAutoMovieResolvedBone | undefined,
): IAutoMovieVector3 | undefined {
  return bone === undefined
    ? undefined
    : AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(bone.worldRotation),
        { x: 0, y: -1, z: 0 },
      );
}

/*
 * The canonical heel socket stays on the same datum at the fitted keys and
 * in point-only reads for the retained leg.
 */
function prepareHeel(
  heel: Region,
  outward: IAutoMovieVector3 | undefined,
): (aimed: IAimed) => ISupportContactForm {
  const world: IAutoMovieVector3 | undefined =
    outward === undefined ? undefined : AutoMovieEngineVector3.scale(outward, -1);
  return ({ point, axes }) => ({
    target: {
      bone: heel.bone,
      point: heel.point,
      goal: point,
      axes,
      ...(world === undefined ? {} : { normal: { local: heel.normal, world } }),
    },
  });
}

/*
 * A foot's form, its sole laid on a named target's normal.
 */
function prepareFoot(
  { toes, toe, foot }: ISide,
  { target }: IAutoMovieMotionHumanSupport.IContact,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  const outward: IAutoMovieVector3 | undefined =
    target !== "on" && target?.kind === "point" && target.frame === "world"
      ? target.normal
      : undefined;
  const world: IAutoMovieVector3 =
    outward === undefined
      ? { x: 0, y: -1, z: 0 }
      : AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(outward),
          -1,
        );
  return ({ point, floor, axes }) => ({
    target: {
      bone: toes,
      goal: point,
      axes,
      ...(normals
        ? { normal: { local: { ...toe! }, world: { ...world } } }
        : {}),
    },
    ...(floor ? { bearing: foot } : {}),
  });
}

/*
 * A trunk part's form.
 */
function prepareTrunk(
  region: Region,
  bearing: RegExp,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  return prepareBone("hips", region, bearing, normals);
}

/*
 * The form of a part that bears by its bone on the floor and by its region
 * above it.
 */
function prepareBone(
  bone: AutoMovieHumanoidBone,
  region: Region,
  bearing: RegExp,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  return ({ point, floor, axes }) =>
    floor
      ? { target: { bone, goal: point, axes }, bearing }
      : {
          target: {
            bone: region.bone,
            point: region.point,
            goal: point,
            axes,
            ...(normals
              ? {
                  normal: { local: region.normal, world: { x: 0, y: -1, z: 0 } },
                }
              : {}),
          },
        };
}

/*
 * A hand's form.
 */
function prepareHand(
  body: IAutoMovieMotionHumanBody,
  side: ISide,
  c: IAutoMovieMotionHumanSupport.IContact,
  normals: boolean,
): (aimed: IAimed) => ISupportContactForm {
  // A palm-to-palm clasp fixes the exposed palm surface on both bodies.
  const clasp: boolean =
    c.target !== "on" &&
    c.target?.kind === "person" &&
    (c.target.region === "palmLeft" || c.target.region === "palmRight");
  const surface: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    side.hand === "leftHand" ? "left" : "right",
    c.kind === "grip" && !clasp ? "grip" : "palm",
  )();
  const bears: boolean = normals && c.kind === "bear";
  return ({ point, floor, axes }) => ({
    target: {
      bone: side.hand,
      ...(floor ? {} : { point: surface.point }),
      goal: point,
      axes,
      ...(bears
        ? { normal: { local: surface.normal, world: { x: 0, y: -1, z: 0 } } }
        : {}),
      // A grip that states its turn holds the hand at it.
      ...(c.kind === "grip" && c.rotation !== undefined
        ? { rotation: c.rotation }
        : {}),
    },
    ...(floor ? { bearing: side.handBearing } : {}),
  });
}
