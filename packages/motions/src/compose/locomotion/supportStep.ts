import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareShankTilt } from "../../carrier/internal/shankTilt";
import { CrawlData } from "../../floor/internal/CrawlData";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { prepareSupportTrajectoryFootHeading } from "./supportTrajectory";
import { prepareSupportTrajectorySwings } from "./supportTrajectory";
import { prepareSupportTrajectoryHeel } from "./supportTrajectory";
import { prepareSupportContactPoints } from "./supportContact";
import { prepareSupportContactSwing } from "./supportContact";
import type { ISupportTrajectoryCrossing } from "./supportTrajectory";
import type { ISupportPlanKey } from "./supportPlan";
import type { ISupportTrajectoryTrajectory } from "./supportTrajectory";
import type { ISupportContactPlaced } from "./supportContact";
import type { ISupportContactPoint } from "./supportContact";
import type { SupportContactForm } from "./supportContact";
import type { SupportContactPlace } from "./supportContact";
import type { SupportFloorLaid } from "./prepareSupportFloor";
import type { SupportKeySolve } from "./supportKey";

/*
 * The keys of one step: the stepping limbs let go and swing while the rest
 * bear, then set down (a contact broken, then made: Escande, Kheddar and
 * Miossec 2013). A trajectory routes a foot over its waypoints, one lift key per
 * waypoint, the lift's two thirds of the move shared evenly among the
 * stretches. A foot stepping across the floor with no trajectory lifts clear before
 * it travels and sets down from above its new place: one lift key over its old
 * place and one over its new, each a stepping limb's rise (`CrawlData.LIFT`) up, so
 * its sole leaves and meets the floor vertically and never travels within the
 * floor band. Its heel leaves first, risen as far as keeps the ankle within a
 * weightless ankle's dorsiflexion, and comes down above where the set-down key
 * lays it, so the foot does not turn on the floor; a foot stepping to a named
 * floor place comes down over that place, its heel levelled beneath the raised
 * toe, and the set-down is solved from there. A swing that only rose over the
 * middle of the step carried the sole across the floor at lift-off and set-down
 * (the staged clinch's 1.3 m/s skates). Any other step keeps the single
 * mid-step lift. A body its kept supports seat on its seat, with no foot
 * bearing, turns toward the arriving stance's heading over the lift keys, by
 * each key's ratio of the step, as it swivels on its seat.
 * Parameter fixed: The plan's body, forms, solver and route.
 * Returns: The step's keys, by its limbs, places and clock.
 */
export function prepareSupportStep(
  fixed: ISupportStepFixed,
): (props: ISupportStepProps) => ISupportStepped {
  const { body, form, solve, heels, record, trajectory } = fixed;
  const headingLeft: ReturnType<typeof prepareSupportTrajectoryFootHeading> =
    prepareSupportTrajectoryFootHeading(body, "left");
  const headingRight: ReturnType<typeof prepareSupportTrajectoryFootHeading> =
    prepareSupportTrajectoryFootHeading(body, "right");
  const leftFoot: IFoot = footOf(body, "left");
  const rightFoot: IFoot = footOf(body, "right");
  const tilt: ReturnType<typeof prepareShankTilt> = prepareShankTilt(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (props: ISupportStepProps): ISupportStepped => {
    const { kept, added, stance } = props;
    // The floor places so far, which the places of the key before and of the
    // arriving stance read.
    let laid: SupportFloorLaid = props.laid;
    let oldPlace: SupportContactPlace = props.old(laid);
    let place: SupportContactPlace = props.located(laid);
    const crossings: ICrossing[] = props.moved.map(
      (contact: ISupportContactPlaced): ICrossing => {
        const previous: ISupportContactPlaced = props.from(contact);
        const waypoints: readonly IAutoMovieVector3[] =
          trajectory?.via?.(previous, contact) ?? [];
        const old: IAutoMovieVector3 | null = oldPlace(previous);
        const onto: IAutoMovieVector3 | null = place(contact);
        const foot: IFoot | undefined =
          contact.part === "leftFoot"
            ? leftFoot
            : contact.part === "rightFoot"
              ? rightFoot
              : undefined;
        return {
          contact,
          previous,
          waypoints,
          old,
          onto,
          foot,
          swing: prepareSupportContactSwing(form, contact, CrawlData.LIFT),
          // A foot stepping across the floor with no trajectory clears it at
          // both ends, whether its new place is named on the floor (a crutch
          // walk's footfall) or left to the set-down's solve.
          cleared:
            waypoints.length === 0 &&
            foot !== undefined &&
            old !== null &&
            supportContactOnFloor(old) &&
            (onto === null || supportContactOnFloor(onto)),
        };
      },
    );
    const cleared: readonly ICrossing[] = crossings.filter(
      (crossing: ICrossing): boolean => crossing.cleared,
    );
    // When a foot climbs from the floor with both hands and the other knee
    // already bearing on the raised surface, keep that fitted support pose as
    // the starting preference. Rebuilding the previous stance's half-kneel can
    // move the knee away from its placed target before the swing is solved.
    const single: ICrossing | undefined =
      crossings.length === 1 ? crossings[0] : undefined;
    const raisedFromTripod: boolean =
      single?.foot !== undefined &&
      single.old !== null &&
      supportContactOnFloor(single.old) &&
      single.onto !== null &&
      !supportContactOnFloor(single.onto) &&
      kept.length === 3 &&
      kept.every(
        (contact: ISupportContactPlaced): boolean =>
          !supportContactOnFloor(oldPlace(contact)),
      ) &&
      kept.filter(({ part }): boolean => part.endsWith("Hand")).length === 2 &&
      kept.some(({ part }): boolean => part.endsWith("Knee"));
    const steps: number = Math.max(
      cleared.length > 0 ? 2 : 1,
      ...crossings.map(
        (crossing: ICrossing): number => crossing.waypoints.length,
      ),
    );
    const interval: number =
      steps === 1 ? props.move / 3 : (2 * props.move) / (3 * (steps + 1));
    // A stepping foot's trajectory keeps the heading it leaves with (turned out
    // from the body's), read once from the key it leaves.
    const first: IAutoMovieMotionHumanPosture = props.before;
    const left: number = headingLeft(first);
    const right: number = headingRight(first);
    // A body the step's kept supports seat on its seat, and carry on no foot,
    // turns toward the arriving stance's heading over the lift keys, by each
    // key's ratio of the step: turning about its seat keeps its centre of mass
    // over the base that bears, which is all the held body below asks of a
    // single support. A car's trailing leg comes in as the pelvis swivels on the
    // seat (Komaris et al. 2020, International Biomechanics 7:9); held at the
    // leaving heading, a seated hip cannot carry the foot across a half-turned
    // pelvis onto its rest. A body on its hands and knees is not seated: its
    // base turns only by stepping.
    const seatedOn: boolean =
      kept.some(
        (contact: ISupportContactPlaced): boolean => contact.part === "seat",
      ) &&
      !kept.some(
        (contact: ISupportContactPlaced): boolean =>
          contact.part === "leftFoot" || contact.part === "rightFoot",
      );
    const swivel: number = seatedOn
      ? AutoMovieEngineMath.wrapDegrees(
          props.arriving(first, place).yaw - first.yaw,
        )
      : 0;
    function turned(
      posture: IAutoMovieMotionHumanPosture,
      l: number,
    ): IAutoMovieMotionHumanPosture {
      return swivel === 0
        ? posture
        : { ...posture, yaw: first.yaw + (swivel * (l + 1)) / (steps + 1) };
    }
    // A stance that names its shoulders' height holds both shoulder joints
    // there in the step's lift keys, the body hanging on its hands.
    const height: number | undefined = stance.shoulders;
    const shoulders: IAutoMovieMotionHumanBodyFitTypes.ITarget[] =
      height === undefined
        ? []
        : (["leftUpperArm", "rightUpperArm"] as const).map(
            (
              bone: AutoMovieHumanoidBone,
            ): IAutoMovieMotionHumanBodyFitTypes.ITarget => ({
              bone,
              goal: { x: 0, y: height, z: 0 },
              axes: ["y"],
            }),
          );
    const route: ReturnType<typeof prepareSupportTrajectorySwings> =
      prepareSupportTrajectorySwings(
        (foot: AutoMovieHumanSide): number => (foot === "left" ? left : right),
        crossings,
        steps,
        oldPlace,
        place,
      );
    const union: ISupportContactPlaced[] = [...kept, ...added];
    function setDown(
      from: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture {
      return solve(
        props.arriving(from, place),
        from,
        union,
        place,
        `bear${props.index}`,
        heels(union, place),
        false,
        stance.prefer !== undefined,
      );
    }
    // The set-down key, solved once the first lift is known, places each
    // cleared foot's new end that no place names.
    const unnamed: number = crossings.findIndex(
      (crossing: ICrossing): boolean =>
        crossing.cleared && crossing.onto === null,
    );
    const ends: ReturnType<typeof prepareSupportContactPoints> =
      prepareSupportContactPoints(
        body,
        cleared.map(
          ({ contact }: ICrossing): ISupportContactPoint => ({
            contact,
            at: null,
          }),
        ),
      );
    // A cleared foot's heel over its old place leaves first, as the forefoot
    // rocker lifts it: risen as far as keeps its ankle within a weightless
    // ankle's dorsiflexion over the shank the foot stood on.
    function heelLeaving(
      foot: IFoot,
      toe: IAutoMovieVector3,
      start: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanBodyFitTypes.ITarget {
      const bones: IAutoMovieResolvedBones = bonesOf(resolve(start).pose);
      const heel: IAutoMovieVector3 = foot.heel(bones[foot.heelIndex]!);
      const facing: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: toe.x - heel.x,
        y: 0,
        z: toe.z - heel.z,
      });
      const lean: number = tilt(
        bones[foot.hipIndex]!.worldPosition,
        bones[foot.ankleIndex]!.worldPosition,
        facing,
      );
      const excess: number = Math.max(
        0,
        lean -
          (AutoMovieEngineAnkleDorsiflexion.unloaded -
            SUPPORT_STEP_DORSAL_MARGIN),
      );
      return heelTarget(
        foot,
        heel,
        CrawlData.LIFT +
          Math.hypot(toe.x - heel.x, toe.z - heel.z) *
            Math.sin(excess * AutoMovieEngineQuaternion.DEG2RAD),
      );
    }
    // Over its new place the heel is above where the set-down key lays it, so
    // the foot lowers onto its place without turning there.
    function heelArriving(
      foot: IFoot,
      landed: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanBodyFitTypes.ITarget {
      const bones: IAutoMovieResolvedBones = bonesOf(resolve(landed).pose);
      return heelTarget(
        foot,
        foot.heel(bones[foot.heelIndex]!),
        CrawlData.LIFT,
      );
    }
    const keys: ISupportStepKey[] = [];
    let time: number = props.time;
    let landed: IAutoMovieMotionHumanPosture | undefined;
    let above: readonly IAutoMovieVector3[] = [];
    let start: IAutoMovieMotionHumanPosture = first;
    for (let l: number = 0; l < steps; l++) {
      const lift: string =
        l === 0 ? `lift${props.index}` : `lift${props.index}Via${l + 1}`;
      time += interval;
      // The lift shifts the body onto the supports it keeps. Until the
      // stepping limb sets down those supports alone bear, so each later
      // key of the swing prefers the body as the key before it bore and
      // only the stepping limb travels: in single support the centre of
      // mass stays over the base of support that bears (Winter 1995, Gait
      // Posture 3:193). Preferring a stance's own posture mid-swing swung
      // the trunk back toward the middle in the air (f-small's wall step,
      // 0.11 m of eye out and back within 0.1 s).
      const preferred: IAutoMovieMotionHumanPosture = turned(
        l === 0 && !raisedFromTripod ? props.leaving(start, oldPlace) : start,
        l,
      );
      if (l === 1 && unnamed !== -1) {
        const set: IAutoMovieMotionHumanPosture = setDown(start);
        landed = set;
        above = ends(set).map(up);
      }
      let n: number = 0;
      const swings: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [];
      for (let p: number = 0; p < crossings.length; ++p) {
        const { old, onto, foot, waypoints, ...crossing }: ICrossing =
          crossings[p]!;
        // Over each cleared foot's new end, in the order of `cleared`. A named
        // place is its own new end; the set-down is then solved from the lift
        // over it, which already stands nearest to it.
        const over: IAutoMovieVector3 | undefined =
          waypoints.length > 0
            ? waypoints[Math.min(l, waypoints.length - 1)]
            : !crossing.cleared
              ? undefined
              : l === 0
                ? up(old!)
                : onto !== null
                  ? up(onto)
                  : above[n];
        if (crossing.cleared) ++n;
        const top: IAutoMovieMotionHumanBodyFitTypes.ITarget | null =
          crossing.swing(old, onto, over);
        if (top === null) continue;
        swings.push(top);
        if (foot === undefined) continue;
        // Over a named place no set-down is solved yet to lay the heel
        // above, so it is levelled beneath the raised toe instead.
        const set: boolean =
          landed !== undefined && (l > 1 || unnamed <= p);
        // The toe joint's elevation alone leaves the ankle free to point the
        // heel into the floor; level the rigid hindfoot beneath the raised
        // toe.
        swings.push(
          crossing.cleared && l === 0
            ? heelLeaving(foot, old!, start)
            : crossing.cleared && set
              ? heelArriving(foot, landed!)
              : foot.level(top.goal),
        );
      }
      const posture: IAutoMovieMotionHumanPosture = solve(
        preferred,
        start,
        kept,
        oldPlace,
        lift,
        [...heels(kept, oldPlace), ...shoulders, ...swings],
        false,
        false,
      );
      keys.push({
        posture,
        time,
        name: lift,
        contacts: kept,
        located: props.old,
        legs: route(l),
      });
      start = posture;
      laid = record(laid, posture, kept);
      oldPlace = props.old(laid);
      place = props.located(laid);
    }
    time += interval;
    const posture: IAutoMovieMotionHumanPosture = landed ?? setDown(start);
    keys.push({
      posture,
      time,
      name: `bear${props.index}`,
      contacts: union,
      located: props.located,
      legs: route(steps),
    });
    return {
      keys,
      laid: record(laid, posture, union),
      time: time + props.move / 3,
    };
  };
}

/*
 * A point a stepping limb's rise up.
 */
function up(point: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(point, { x: 0, y: CrawlData.LIFT, z: 0 });
}

/*
 * A foot's heel raised over a point.
 */
function heelTarget(
  foot: IFoot,
  heel: IAutoMovieVector3,
  rise: number,
): IAutoMovieMotionHumanBodyFitTypes.ITarget {
  return {
    bone: foot.socket.bone,
    point: foot.socket.point,
    goal: { x: heel.x, y: heel.y + rise, z: heel.z },
    axes: ["x", "y", "z"],
  };
}

/*
 * A stepping foot's fixed datums.
 */
function footOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IFoot {
  const left: boolean = side === "left";
  const socket: IAutoMovieHumanoidSurfaces.IFrame = left
    ? body.surfaces.sockets.heelLeft
    : body.surfaces.sockets.heelRight;
  return {
    socket,
    heel: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    ),
    level: prepareSupportTrajectoryHeel(body, left ? "leftFoot" : "rightFoot"),
    heelIndex: AutoMovieEngineBoneIndex[socket.bone],
    hipIndex: left
      ? AutoMovieEngineBoneIndex.leftUpperLeg
      : AutoMovieEngineBoneIndex.rightUpperLeg,
    ankleIndex: left
      ? AutoMovieEngineBoneIndex.leftFoot
      : AutoMovieEngineBoneIndex.rightFoot,
  };
}

/*
 * Companion types of prepareSupportStep.
 */

/*
 * How far short of a weightless ankle's dorsiflexion a lifting foot's heel
 * rise keeps it, degrees: the closed-form shank differs from the fitted one
 * by a few degrees (provisional, as `unloadedFoot`'s margin).
 */
export const SUPPORT_STEP_DORSAL_MARGIN: number = 3;

/*
 * A stepping foot: its heel socket, the socket's point and its level goal, and
 * the bones its shank is read on.
 */
interface IFoot {
  socket: IAutoMovieHumanoidSurfaces.IFrame;
  heel: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  >;
  level: ReturnType<typeof prepareSupportTrajectoryHeel>;
  heelIndex: number;
  hipIndex: number;
  ankleIndex: number;
}

/*
 * A stepping limb's move: where it leaves and where it sets down, its swing,
 * its foot when it is one, and whether it clears the floor at both ends.
 */
interface ICrossing extends ISupportTrajectoryCrossing {
  old: IAutoMovieVector3 | null;
  onto: IAutoMovieVector3 | null;
  foot: IFoot | undefined;
  swing: ReturnType<typeof prepareSupportContactSwing>;
  cleared: boolean;
}

/*
 * A key's place lookup, by the floor places laid so far.
 */
export type SupportStepLocated = (laid: SupportFloorLaid) => SupportContactPlace;

/*
 * A key whose places read the last floor places.
 */
export interface ISupportStepKey extends Omit<ISupportPlanKey, "place"> {
  /*
   * The contact positions used to form this key's goals.
   */
  located: SupportStepLocated;
}

/*
 * A step's keys, the floor places with them laid, and the seconds after the
 * set-down key.
 */
export interface ISupportStepped {
  keys: readonly ISupportStepKey[];
  laid: SupportFloorLaid;
  time: number;
}

/*
 * What every step of a support sequence shares.
 */
export interface ISupportStepFixed {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The plan's contact forms.
   */
  form: SupportContactForm;

  /*
   * The plan's key solver.
   */
  solve: SupportKeySolve;

  /*
   * The trajectory's level-heel goals of the contacts.
   */
  heels: (
    contacts: readonly ISupportContactPlaced[],
    place: SupportContactPlace,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget[];

  /*
   * The floor places with a key's newly held contacts laid on it.
   */
  record: (
    laid: SupportFloorLaid,
    posture: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
  ) => SupportFloorLaid;

  /*
   * The staged route, if any.
   */
  trajectory: ISupportTrajectoryTrajectory | undefined;
}

/*
 * One step of the support sequence.
 */
export interface ISupportStepProps {
  /*
   * The stance's index.
   */
  index: number;

  /*
   * The posture of the key before, the step's start.
   */
  before: IAutoMovieMotionHumanPosture;

  /*
   * The floor places laid so far.
   */
  laid: SupportFloorLaid;

  /*
   * The contacts that set down anew.
   */
  moved: readonly ISupportContactPlaced[];

  /*
   * The contact a moved one leaves.
   */
  from: (contact: ISupportContactPlaced) => ISupportContactPlaced;

  /*
   * The contacts that bear through the step.
   */
  kept: readonly ISupportContactPlaced[];

  /*
   * The stance's new contacts.
   */
  added: readonly ISupportContactPlaced[];

  /*
   * The stance it arrives at.
   */
  stance: IAutoMovieMotionHumanSupport.IStance;

  /*
   * The places of the key before.
   */
  old: SupportStepLocated;

  /*
   * The places of the arriving stance.
   */
  located: SupportStepLocated;

  /*
   * The preferred posture over a key of the stance the step leaves, and of the
   * one it arrives at, by their places.
   */
  leaving: SupportStepPreferred;
  arriving: SupportStepPreferred;

  /*
   * Seconds since the start at the step's start.
   */
  time: number;

  /*
   * The move's seconds.
   */
  move: number;
}

/*
 * A stance's preferred posture over a key, by its places.
 */
type SupportStepPreferred = (
  from: IAutoMovieMotionHumanPosture,
  place: SupportContactPlace,
) => IAutoMovieMotionHumanPosture;
