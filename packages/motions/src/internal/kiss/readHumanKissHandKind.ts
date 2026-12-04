import { placeHumanTouchReach } from "../touch-contact/placeHumanTouchReach";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineKinematics,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
} from "@automovie/interface";
import { HUMAN_REACH_LEAN_LIMIT } from "../reach-range/HUMAN_REACH_LEAN_LIMIT";
import type { IHumanTrunkSurface } from "../../compose/internal/IHumanTrunkSurface";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { prepareHumanTouchEffectorPoint } from "../../compose/internal/prepareHumanTouchEffectorPoint";
import { prepareHumanTouchLaidRest } from "../touch-placement/prepareHumanTouchLaidRest";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareKissBody } from "./prepareKissBody";
import { prepareKissPitch } from "./prepareKissPitch";
import { handKissSide } from "./handKissSide";

/**
 * One meeting for the two roles of a hand kiss. At the required hand attitude
 * the presenting wrist is a fixed offset from its back of hand, so the lips
 * must meet a point in that translated reach sphere. The kisser's forward bow
 * traces an arc about the hips. The nearest point on the arc brackets the first
 * shared point the arm can reach.
 */
/**
 * Build the hand kiss's meeting for one hand and hold.
 * Parameter side: Which of the presenter's hands is kissed.
 * Parameter hold: Seconds of lip contact.
 * Returns: The meeting kind whose roles are the kisser and presenter.
 */
export function readHumanKissHandKind(
  side: AutoMovieHumanSide,
  hold: number,
): IAutoMovieMotionMeetingKind {
  return {
    name: `kissHand-${side}`,
    roles: ["kisser", "presenter"],
    contacts: { contact: { height: 1, range: 0, facing: "performer" } },
    surfaces: (
      roles: readonly IAutoMovieMotionMeetingRole[],
    ): Record<string, IAutoMovieMotionMeetingKind.ISurface> => ({
      contact: readHumanKissHandMeetingPoint(roles[0]!, roles[1]!, side),
    }),
    timing: (role, contacts): IAutoMovieMotionMeetingTiming => {
      const point: IAutoMovieVector3 = contacts.contact!;
      const ready: number =
        role.name === "presenter"
          ? Math.max(
              humanTimingTransport(
                AutoMovieEngineVector3.distance(
                  point,
                  prepareHumanTouchEffectorPoint(role.body, side, handKissSide)(role.bones),
                ),
              ),
              role.entry === undefined
                ? 0
                : placeHumanTouchReach(
                    role.body,
                    role.entry,
                    side,
                    handKissSide,
                    point,
                    "across",
                    readHumanKissAcross(point, role.posture.root),
                  ),
            )
          : humanTimingTransport(
              AutoMovieEngineVector3.distance(point, readHumanKissNeutralMouth(role)),
            );
      return { ready, stroke: ready, relax: ready + hold };
    },
  };
}

/*
 * The displayed mouth on the role's unbowed entry.
 */
function readHumanKissNeutralMouth(role: IAutoMovieMotionMeetingRole): IAutoMovieVector3 {
  const region: IAutoMovieMotionMeetingRole["body"]["surfaces"]["regions"]["mouth"] =
    role.body.surfaces.regions.mouth;
  return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    region,
  )(role.bones[AutoMovieEngineBoneIndex[region.bone]]!);
}

/*
 * The smallest forward bow on the shared arm reach, in world metres.
 */
function readHumanKissHandMeetingPoint(
  kisser: IAutoMovieMotionMeetingRole,
  presenter: IAutoMovieMotionMeetingRole,
  side: AutoMovieHumanSide,
): IAutoMovieMotionMeetingKind.ISurface {
  const start: IAutoMovieVector3 = readHumanKissNeutralMouth(kisser);
  const shoulder: IAutoMovieVector3 = presenter.bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
  const laid = prepareHumanTouchLaidRest(
    presenter.body,
    side,
    handKissSide,
    "across",
  );
  const wrist = (surface: IAutoMovieMotionMeetingKind.ISurface): IAutoMovieVector3 =>
    laid(presenter.posture, surface, shoulder).point;
  const arm: number =
    presenter.body.measure.upperArm + presenter.body.measure.forearm;
  const region: IAutoMovieMotionMeetingRole["body"]["surfaces"]["regions"]["mouth"] =
    kisser.body.surfaces.regions.mouth;
  const initial: IAutoMovieMotionMeetingKind.ISurface =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    )(kisser.bones[AutoMovieEngineBoneIndex[region.bone]]!);
  const first: IAutoMovieVector3 = wrist(initial);
  if (AutoMovieEngineVector3.distance(shoulder, first) <= arm) return initial;
  const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    shoulder,
    AutoMovieEngineVector3.subtract(start, first),
  );
  const entered: IAutoMovieMotionHumanPosture | undefined =
    kisser.entry?.posture;
  if (entered === undefined)
    throw new Error("A paired hand kiss needs the kisser's entry posture");
  // Bound after narrowing: the hoisted `placed` below reads it.
  const entry: IAutoMovieMotionHumanPosture = entered;
  const hip: IAutoMovieVector3 = kisser.bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const limit: number = HUMAN_REACH_LEAN_LIMIT;
  const closest: number = Math.min(
    limit,
    Math.max(0, prepareKissPitch(hip, entry.yaw, start)(center)),
  );
  const feet: IAutoMovieMotionHumanRise.Stance = {
    left: {
      ankle: kisser.bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
      rotation: kisser.bones[AutoMovieEngineBoneIndex.leftFoot]!.worldRotation,
    },
    right: {
      ankle: kisser.bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
      rotation: kisser.bones[AutoMovieEngineBoneIndex.rightFoot]!.worldRotation,
    },
  };
  const leaning: ReturnType<typeof prepareKissBody> = prepareKissBody(
    kisser.body,
    feet,
    kisser.seated === true,
  );
  const mouth = prepareHumanTrunkRegion({
    body: kisser.body,
    region: "mouth",
  });
  function placed(pitch: number): IHumanTrunkSurface {
    return mouth(leaning(entry, { pitch, roll: 0, raise: 0 }, 1));
  }
  const near: IAutoMovieVector3 = wrist(placed(closest));
  if (AutoMovieEngineVector3.distance(shoulder, near) > arm)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "region",
      value: `handBack${side === "left" ? "Left" : "Right"}`,
      feasible: null,
      reason: "the presented hand cannot reach the kisser's bowed mouth",
      fix: "place the participants within one another's reach",
    });
  const precision: number = (Math.sqrt(Number.EPSILON) * 180) / Math.PI;
  const pitch: number = AutoMovieEngineMath.bracketedBisection(
    (angle: number): boolean =>
      AutoMovieEngineVector3.distance(shoulder, wrist(placed(angle))) > arm,
    0,
    closest,
    precision,
  );
  return placed(pitch);
}

/*
 * Horizontal direction between the presentation and the presenter's stance
 * for its transport clock.
 */
function readHumanKissAcross(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize({
    x: to.x - from.x,
    y: 0,
    z: to.z - from.z,
  });
}
