import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareReach } from "../hand-placement/human-hand/prepareReach";
import { TABLETOP_COSINE } from "../material-contact/geometry/TABLETOP_COSINE";
import { prepareHumanMaterialContactBody } from "../material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactPoint } from "../material-contact/geometry/prepareHumanMaterialContactPoint";
import { prepareHumanMaterialContactWorld } from "../material-contact/geometry/prepareHumanMaterialContactWorld";
import { prepareHumanMaterialContact } from "../material-contact/site/prepareHumanMaterialContact";
import { UP } from "../reference-frames/UP";
import { prepareHumanTrunkPosePivot } from "../trunk-pose/prepareHumanTrunkPosePivot";
import type { IArmWrestleBearing } from "./IArmWrestleBearing";
import type { IArmWrestleTabletop } from "./IArmWrestleTabletop";

type Role = IAutoMovieMotionHumanArmWrestle.Role;
type Pad = IAutoMovieMotionHumanArmWrestle.IParamsPad;

/**
 * Fit a joined palm frame and two seated elbow bearings on their finite faces.
 * The elbow remains on the horizontal section of its wrist-centred forearm
 * sphere. The least seated pitch fit places the upper arm on that joint.
 *
 * WAF rules §8.3.1 supply the requirement that the elbow keeps material
 * contact. The joint test follows MoveIt2's validity-before-admission model
 * while reusing the motion engine's ordinary rig fit and material queries.
 * @see https://www.waf-armwrestling.com/wp-content/uploads/2026/10/2026-WAF-Rules.pdf#page=18
 * @see https://github.com/moveit/moveit2/blob/7c7fcaefc/moveit_core/robot_state/src/robot_state.cpp#L1612-L1628
 */
export function prepareTabletopArmWrestle(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanArmWrestle.IParams,
  pads: Readonly<Record<Role, Pad>>,
): NonNullable<IAutoMovieMotionMeetingKind["tabletop"]> {
  return (roles: readonly IAutoMovieMotionMeetingRole[], instants: IAutoMovieMotionMeetingTiming): IArmWrestleTabletop => {
    const loser = roles.find(({ name }) => name === "loser");
    const winner = roles.find(({ name }) => name === "winner");
    if (loser === undefined || winner === undefined ||
        loser.seated !== true || winner.seated !== true ||
        loser.entry === undefined || winner.entry === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant", axis: "roles", value: roles.map(({ subject }) => subject),
        reason: "arm wrestling needs a seated winner and loser",
        fix: "seat both performers at the table before their contest",
      });
    const table = surface(props.surface, instants);
    const a = surface(pads.loser, instants);
    const b = surface(pads.winner, instants);
    const centre = { ...props.table, y: table.opening().frame.position.y };
    if (prepareHumanMaterialContactPoint(table.opening())(centre) === undefined)
      return refuse("table", props.table, "the clasp centre projects outside the table face");

    const across = AutoMovieEngineVector3.horizontal(
      AutoMovieEngineVector3.subtract(winner.posture.root, loser.posture.root),
    );
    if (AutoMovieEngineVector3.length(across) <= AutoMovieEngineFilmTolerance.SITE)
      return refuse("table", props.table, "the seated performers have no distinct sides of the table");
    const normal = AutoMovieEngineVector3.normalize(across);
    const reverse = AutoMovieEngineVector3.scale(normal, -1);
    const position: IAutoMovieVector3 = {
      ...centre,
      y: Math.min(
        a.opening().frame.position.y + loser.body.measure.forearm,
        b.opening().frame.position.y + winner.body.measure.forearm,
      ),
    };
    const frames = { loser: palm(normal), winner: palm(reverse) };
    const first = fit(loser, a, position, normal);
    const second = fit(winner, b, position, reverse);
    return {
      frames,
      elbows: { loser: first.support, winner: second.support },
      poses: { loser: first.pose, winner: second.pose },
      pitch: { loser: first.pitch, winner: second.pitch },
      bearings: { loser: first.bearing, winner: second.bearing },
    };

    function palm(outward: IAutoMovieVector3): IAutoMovieRigidTransform {
      return {
        position,
        rotation: AutoMovieEngineMath.quaternionFromBasis(
          AutoMovieEngineVector3.cross(outward, UP), outward, UP,
        ),
      };
    }
  };

  function surface(pad: Pad, instants: IAutoMovieMotionMeetingTiming) {
    const reader = context.prop(pad.prop);
    const site = prepareHumanMaterialContact(reader, pad.point)(instants.stroke);
    if (site === undefined || reader.restsThrough?.(instants.relax) !== true)
      return refuse("surface", pad, "the contest needs a stationary finite receiving face");
    const face = site.opening();
    const up = AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, UP);
    if (AutoMovieEngineVector3.dot(up, UP) < TABLETOP_COSINE)
      return refuse("surface", pad, "the receiving face does not point up");
    return site;
  }

  function fit(
    role: IAutoMovieMotionMeetingRole,
    site: ReturnType<typeof surface>,
    palm: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): { pose: IAutoMoviePose; support: IAutoMovieRigidTransform; pitch: number; bearing: IArmWrestleBearing } {
    const { body } = role;
    const entry = role.entry!;
    const face = site.opening();
    const wrist = prepareReach(body, "right", "palm", "flat")({
      point: palm, normal, forward: UP,
    });
    const shoulder = role.bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const inPlane = AutoMovieEngineVector3.horizontal(AutoMovieEngineVector3.subtract(shoulder, wrist.point));
    const toward = AutoMovieEngineVector3.length(inPlane) > AutoMovieEngineFilmTolerance.SITE
      ? AutoMovieEngineVector3.normalize(inPlane)
      : AutoMovieEngineVector3.scale(normal, -1);
    const lean = prepareHumanTrunkPosePivot(body);
    const shoulderAt = preparePoseBones(body, ["rightUpperArm"]);
    const resolve = prepareResolveHumanPosture(body);
    const entered: IAutoMovieMotionHumanPosture = entry.posture;
    const onFace = prepareHumanMaterialContactPoint(face);
    const world = prepareHumanMaterialContactWorld(face);
    const read = preparePoseBones(body, ["rightLowerArm", "rightHand"]);
    const readPalm = prepareFrame(body, "right", "palm", "flat");
    const contact = prepareHumanMaterialContactBody(body, ["rightLowerArm"], site.prepareContact());
    const initialY = face.frame.position.y + body.measure.forearmRadius;
    const initial = place(initialY);
    // The nominal radius starts the fit. The actual collider supplies its
    // vertical correction where a fleshy elbow bears on the receiving face.
    const settled = Math.abs(initial.bearing.clearance) <= AutoMovieEngineFilmTolerance.REFINEMENT
      ? initial : place(initialY - initial.bearing.clearance);
    if (settled.bearing.clearance > AutoMovieEngineFilmTolerance.SITE ||
        settled.bearing.clearance < -AutoMovieEngineFilmTolerance.RIGID)
      return refuse("clasp", role.subject, "the planted elbow is outside the material contact tolerance");
    return {
      pose: settled.pose,
      support: { ...face.frame, position: world(settled.bearing.point) },
      pitch: settled.pitch,
      bearing: { support: site.support, material: settled.bearing, read: measure },
    };

    function measure(bones: IAutoMovieResolvedBones): ReturnType<typeof contact> {
      return contact(bones, face.frame);
    }

    function place(elbowY: number) {
      const sq = body.measure.forearm ** 2 - (wrist.point.y - elbowY) ** 2;
      if (sq < 0) return refuse("clasp", role.subject, "the clasp is above the braced forearm's reach");
      const elbow = AutoMovieEngineVector3.addScaled({ ...wrist.point, y: elbowY }, toward, Math.sqrt(sq));
      if (onFace(elbow) === undefined)
        return refuse("surface", role.subject, "the shoulder-side elbow point falls outside its receiving face");
      const towardTable = AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(elbow, shoulder), normal) >= 0;
      const reach = AutoMovieEngineMath.bracketedMinimum(miss,
        towardTable ? 0 : -90, towardTable ? 90 : 0, AutoMovieEngineRomTolerance);
      if (reach.value > AutoMovieEngineFilmTolerance.SITE)
        return refuse("clasp", role.subject, "the seated shoulder does not close its upper arm onto the elbow point");
      const set = leaning(reach.at);
      const pose = resolve({
        ...set,
        limbs: {
          ...set.limbs,
          rightArm: { point: wrist.point, rotation: wrist.rotation, bend: elbow, elbow: "placed" },
        },
      }).pose;
      const bones = read(pose);
      const lower = bones[AutoMovieEngineBoneIndex.rightLowerArm]!;
      const reached = bones[AutoMovieEngineBoneIndex.rightHand]!;
      const shown = readPalm(bones);
      const bearing = measure(bones);
      if (AutoMovieEngineVector3.distance(lower.worldPosition, elbow) > AutoMovieEngineFilmTolerance.SITE ||
          AutoMovieEngineVector3.distance(reached.worldPosition, wrist.point) > AutoMovieEngineFilmTolerance.SITE ||
          AutoMovieEngineVector3.distance(shown.point, palm) > AutoMovieEngineFilmTolerance.SITE ||
          AutoMovieEngineVector3.dot(shown.normal, normal) < TABLETOP_COSINE ||
          AutoMovieEngineVector3.dot(shown.forward, UP) < TABLETOP_COSINE ||
          bearing === undefined)
        return refuse("clasp", role.subject, "the solved palm and elbow cannot share the authored key within the film contact bounds");
      return { pose, bearing, pitch: reach.at };

      function leaning(pitch: number): IAutoMovieMotionHumanPosture {
        return lean(entered, { pitch, roll: 0 });
      }
      function miss(pitch: number): number {
        const at = shoulderAt(resolve(leaning(pitch)).pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
        return Math.abs(AutoMovieEngineVector3.distance(at, elbow) - body.measure.upperArm);
      }
    }
  }

  function refuse(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: axis === "surface" ? "affordance" : "reach", axis, value, reason,
      fix: "put both seats and the clasp within reach of the receiving table faces",
    });
  }
}
