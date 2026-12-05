import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGraspReachStanding } from "../grasp/prepareHumanGraspReachStanding";
import { prepareHumanGraspSearch } from "../body-kinematics/prepareHumanGraspSearch";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "./prepareHumanColliderPlacementPlace";
import {
  prepareHumanHandAlignment,
} from "../hand-kinematics/prepareHumanHandAlignment";
import {
  preparePlaceHumanHandSurface,
} from "../hand-placement/preparePlaceHumanHandSurface";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanMeetingClaspForward } from "../meeting-contacts/humanMeetingClaspForward";
import { open as humanClaspOpen } from "../meeting-contacts/human-clasp/open";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { bones as humanClaspClearanceBones } from "../meeting-contacts/human-clasp-clearance/bones";
import { TURNS as HUMAN_CLASP_TURNS } from "../meeting-contacts/human-clasp/TURNS";
import { REACHED as HUMAN_CLASP_REACHED } from "../meeting-contacts/human-clasp/REACHED";

/**
 * Pick both palm turns at one fixed contact, keeping the pump reachable.
 * Like `HumanClasp`, test open hands before choosing a pair. Use the posed
 * palm, digit and forearm profile shapes as in `HandOverlap`, allowing the
 * intended hand-on-hand contact and requiring clearance from both forearms.
 */
export function fitHumanMeetingClasp(
  a: IPalm,
  b: IPalm,
  amplitude: number,
): Readonly<Record<string, number>> {
  const [first, second]: readonly [IPalm, IPalm] =
    a.role.subject < b.role.subject ? [a, b] : [b, a];
  const one: ReturnType<typeof candidates> = candidates(first, amplitude);
  const two: ReturnType<typeof candidates> = candidates(second, amplitude);
  const clears: ReturnType<typeof prepareClearance> = prepareClearance(
    one.segments,
    two.segments,
    `${first.side}LowerArm`,
    `${second.side}LowerArm`,
  );
  let best: Readonly<Record<string, number>> | undefined;
  let least: number = Infinity;
  for (const x of one.fits)
    for (const y of two.fits) {
      const cost: number =
        Math.max(costOf(x.reach, first), costOf(y.reach, second)) +
        0.01 * (Math.abs(x.reach.turn) + Math.abs(y.reach.turn));
      if (
        cost >= least ||
        AutoMovieEngineVector3.distance(x.palm, y.palm) >
          AutoMovieEngineFilmTolerance.SITE ||
        !clears(x.segments, y.segments)
      )
        continue;
      least = cost;
      best = { [first.role.name]: x.reach.turn, [second.role.name]: y.reach.turn };
    }
  if (best !== undefined) return best;
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "roles",
    value: [first.role.subject, second.role.subject],
    reason: `${first.role.subject} and ${second.role.subject} have no shared handshake turn that reaches the pump and clears both forearms at the clasp`,
    fix: "bring the performers within reach of a clear palm-to-palm clasp",
  });
}

/** One role's palm at the shared placement. */
interface IPalm {
  role: IAutoMovieMotionMeetingRole;
  side: AutoMovieHumanSide;
  surface: IAutoMovieMotionMeetingKind.ISurface;
}

/** One reached turn and its displayed material colliders. */
interface ICandidate {
  reach: IAutoMovieMotionHumanGrasp.IReach;
  palm: IAutoMovieVector3;
  segments: readonly IHumanColliderPlacementPlaced[];
}

interface ICandidates {
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[];
  fits: readonly ICandidate[];
}

/** Fit and place each turn once, before comparing it with the other hand. */
function candidates(
  { role, side, surface }: IPalm,
  amplitude: number,
): ICandidates {
  const { body } = role;
  const entered: IAutoMovieMotionHumanPosture =
    role.entry?.posture ?? prepareHumanGraspReachStanding(body)(role.bones);
  const posture: IAutoMovieMotionHumanPosture = {
    ...entered,
    joints: { ...entered.joints, ...humanClaspOpen(body, side) },
  };
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    body,
    side,
  )(posture);
  const search: ReturnType<ReturnType<typeof prepareHumanGraspSearch>> =
    prepareHumanGraspSearch(body, side)(posture, bend);
  const palm: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "palm",
    "flat",
  )();
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment(palm);
  const facing: IAutoMovieQuaternion = align({
    normal: surface.normal,
    forward: humanMeetingClaspForward(surface.normal, side),
  });
  const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(surface.normal);
  const wristAt: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(palm.point);
  const bones: ReturnType<typeof humanClaspClearanceBones> =
    humanClaspClearanceBones(side);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    bones,
  );
  const segments: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter((segment) =>
      bones.some((bone) => bone === segment.bone),
    );
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace<undefined>> =
    prepareHumanColliderPlacementPlace(segments);
  const stroke: readonly number[] = [-amplitude, amplitude];
  const fits: ICandidate[] = [];
  for (const turn of HUMAN_CLASP_TURNS) {
    const reach: IAutoMovieMotionHumanGrasp.IReach = search(
      (angle: number): IAutoMovieMotionHumanHand.IWrist =>
        wristAt(
          surface.point,
          AutoMovieEngineQuaternion.multiply(about(angle), facing),
        ),
      [0],
      (wrist: IAutoMovieMotionHumanHand.IWrist): IAutoMovieMotionHumanGrasp.IKey[] =>
        stroke.map(
          (lift: number): IAutoMovieMotionHumanGrasp.IKey => ({
            posture,
            wrist: {
              ...wrist,
              point: { ...wrist.point, y: wrist.point.y + lift },
            },
            bend,
          }),
        ),
      [turn],
    );
    if (reach.miss > HUMAN_CLASP_REACHED) continue;
    fits.push({
      reach,
      palm: AutoMovieEngineVector3.add(
        reach.shown.point,
        AutoMovieEngineQuaternion.rotateVector(reach.shown.rotation, palm.point),
      ),
      segments: place(read(reach.pose)),
    });
  }
  return { segments, fits };
}

type ShapeDistance = ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance>;

interface IPair {
  first: number;
  second: number;
  shapes: readonly ShapeDistance[];
}

/** Prepare the full profile shape pairs involving either forearm. */
function prepareClearance(
  first: readonly IAutoMovieMotionHumanColliders.ISegment[],
  second: readonly IAutoMovieMotionHumanColliders.ISegment[],
  forearmA: string,
  forearmB: string,
): (
  a: readonly IHumanColliderPlacementPlaced[],
  b: readonly IHumanColliderPlacementPlaced[],
) => boolean {
  const pairs: IPair[] = [];
  for (const [i, a] of first.entries())
    for (const [j, b] of second.entries())
      if (a.bone === forearmA || b.bone === forearmB)
        pairs.push({
          first: i,
          second: j,
          shapes: a.shapes.flatMap((u) =>
            b.shapes.map((v) =>
              AutoMovieEnginePhysics.preparePhysicalShapePairDistance(u, v),
            ),
          ),
        });
  return (a, b): boolean =>
    a.length === first.length &&
    b.length === second.length &&
    first.some((segment) => segment.bone === forearmA && segment.shapes.length > 0) &&
    second.some((segment) => segment.bone === forearmB && segment.shapes.length > 0) &&
    pairs.every(({ first, second, shapes }): boolean =>
      shapes.every((distance): boolean => distance(a[first]!.pose, b[second]!.pose) >= 0),
    );
}

/** Rank the reached pair by its worse hand and the elbow's arc from its hint. */
function costOf(reach: IAutoMovieMotionHumanGrasp.IReach, palm: IPalm): number {
  return reach.miss + (1000 * reach.departure * Math.PI * palm.role.body.measure.upperArm) / 180;
}
