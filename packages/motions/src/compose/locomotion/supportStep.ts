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

import { shankTilt } from "../../carrier/internal/shankTilt";
import { CrawlData } from "../../floor/internal/CrawlData";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { supportTrajectoryFootHeading } from "./supportTrajectory";
import { supportTrajectorySwings } from "./supportTrajectory";
import { supportKeySolved } from "./supportKey";
import { supportContactPoints } from "./supportContact";
import { supportContactSwing } from "./supportContact";
import { supportTrajectoryHeel } from "./supportTrajectory";
import type { ISupportTrajectoryCrossing } from "./supportTrajectory";
import type { ISupportTrajectoryLeg } from "./supportTrajectory";
import type { ISupportPlanKey } from "./supportPlan";
import type { ISupportTrajectoryTrajectory } from "./supportTrajectory";
import type { ISupportContactForm } from "./supportContact";
import type { ISupportContactPoint } from "./supportContact";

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
 * each key's share of the step, as it swivels on its seat.
 * Parameter props: The step's limbs, places, solver and clock.
 * Returns: The seconds after the set-down key.
 */
export function supportStep(props: ISupportStepProps): number {
  const { body, keys, push, form, oldPlace, place, kept, added } = props;
  let seconds: number = props.seconds;
  const crossings: ISupportTrajectoryCrossing[] = props.moved.map(
    (
      contact: IAutoMovieMotionHumanSupport.IContact,
    ): ISupportTrajectoryCrossing => {
      const was: IAutoMovieMotionHumanSupport.IContact = props.from(contact)!;
      return {
        contact,
        previous: was,
        waypoints: props.trajectory?.via?.(was, contact) ?? [],
      };
    },
  );
  // A foot stepping across the floor with no trajectory clears it at both ends,
  // whether its new place is named on the floor (a crutch walk's footfall)
  // or left to the set-down's solve.
  const cleared: ISupportTrajectoryCrossing[] = crossings.filter(
    (crossing: ISupportTrajectoryCrossing): boolean => {
      const old: IAutoMovieVector3 | null = oldPlace(crossing.previous);
      const onto: IAutoMovieVector3 | null = place(crossing.contact);
      return (
        crossing.waypoints.length === 0 &&
        crossing.contact.part.endsWith("Foot") &&
        old !== null &&
        supportContactOnFloor(old) &&
        (onto === null || supportContactOnFloor(onto))
      );
    },
  );
  // When a foot climbs from the floor with both hands and the other knee
  // already bearing on the raised surface, keep that fitted support pose as
  // the starting preference. Rebuilding the previous stance's half-kneel can
  // move the knee away from its placed target before the swing is solved.
  const crossing: ISupportTrajectoryCrossing | undefined =
    crossings.length === 1 ? crossings[0] : undefined;
  const floor: IAutoMovieVector3 | null =
    crossing === undefined ? null : oldPlace(crossing.previous);
  const ledge: IAutoMovieVector3 | null =
    crossing === undefined ? null : place(crossing.contact);
  const raisedFromTripod: boolean =
    crossing?.contact.part.endsWith("Foot") === true &&
    floor !== null &&
    supportContactOnFloor(floor) &&
    ledge !== null &&
    !supportContactOnFloor(ledge) &&
    kept.length === 3 &&
    kept.every(
      (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
        !supportContactOnFloor(oldPlace(contact)),
    ) &&
    kept.filter(({ part }): boolean => part.endsWith("Hand")).length === 2 &&
    kept.some(({ part }): boolean => part.endsWith("Knee"));
  function up(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(point, { x: 0, y: CrawlData.LIFT, z: 0 });
  }
  const steps: number = Math.max(
    cleared.length > 0 ? 2 : 1,
    ...crossings.map(
      (crossing: ISupportTrajectoryCrossing): number =>
        crossing.waypoints.length,
    ),
  );
  const interval: number =
    steps === 1 ? props.move / 3 : (2 * props.move) / (3 * (steps + 1));
  // A stepping foot's trajectory keeps the heading it leaves with (turned out
  // from the body's), read once from the key it leaves.
  const first: IAutoMovieMotionHumanPosture = keys.at(-1)!.posture;
  const headings: Record<AutoMovieHumanSide, number> = {
    left: supportTrajectoryFootHeading(body, first, "left"),
    right: supportTrajectoryFootHeading(body, first, "right"),
  };
  function leaving(foot: AutoMovieHumanSide): number {
    return headings[foot];
  }
  // A body the step's kept supports seat on its seat, and carry on no foot,
  // turns toward the arriving stance's heading over the lift keys, by each
  // key's share of the step: turning about its seat keeps its centre of mass
  // over the base that bears, which is all the held body below asks of a
  // single support. A car's trailing leg comes in as the pelvis swivels on the
  // seat (Komaris et al. 2020, International Biomechanics 7:9); held at the
  // leaving heading, a seated hip cannot carry the foot across a half-turned
  // pelvis onto its rest. A body on its hands and knees is not seated: its
  // base turns only by stepping.
  const seatedOn: boolean =
    kept.some(
      (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
        contact.part === "seat",
    ) &&
    !kept.some((contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
      contact.part.endsWith("Foot"),
    );
  const swivel: number = seatedOn
    ? AutoMovieEngineMath.wrapDegrees(
        props.preference(props.stance, first, place).yaw - first.yaw,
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
  const height: number | undefined = props.stance.shoulders;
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
  function route(stretch: number): void {
    const legs: ISupportTrajectoryLeg[] = supportTrajectorySwings(
      leaving,
      crossings,
      stretch,
      steps,
      oldPlace,
      place,
    );
    if (legs.length === 0) return;
    const phase: number = keys.length - 1;
    props.routes[phase] = [...(props.routes[phase] ?? []), ...legs];
  }
  const union: IAutoMovieMotionHumanSupport.IContact[] = [...kept, ...added];
  function setDown(
    from: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    return supportKeySolved(
      body,
      props.preference(props.stance, from, place),
      from,
      union,
      place,
      `bear${props.index}`,
      props.miss,
      props.heels(union, place),
      form,
      false,
      props.stance.prefer !== undefined,
      props.braced,
    );
  }
  // The set-down key, solved once the first lift is known, places each
  // cleared foot's new end.
  let landed: IAutoMovieMotionHumanPosture | undefined;
  let above: Map<ISupportTrajectoryCrossing, IAutoMovieVector3> | undefined;
  function over(
    crossing: ISupportTrajectoryCrossing,
    l: number,
  ): IAutoMovieVector3 | undefined {
    if (crossing.waypoints.length > 0)
      return crossing.waypoints[Math.min(l, crossing.waypoints.length - 1)];
    if (!cleared.includes(crossing)) return undefined;
    if (l === 0) return up(oldPlace(crossing.previous)!);
    // A named place is its own new end; the set-down is then solved from
    // the lift over it, which already stands nearest to it.
    const onto: IAutoMovieVector3 | null = place(crossing.contact);
    if (onto !== null) return up(onto);
    if (above === undefined) {
      landed = setDown(keys.at(-1)!.posture);
      const ends: IAutoMovieVector3[] = supportContactPoints(
        body,
        landed,
        cleared.map(
          (d: ISupportTrajectoryCrossing): SupportStepAnchor => ({
            contact: d.contact,
            at: null,
          }),
        ),
      );
      above = new Map(
        cleared.map(
          (
            c: ISupportTrajectoryCrossing,
            k: number,
          ): [ISupportTrajectoryCrossing, IAutoMovieVector3] => [
            c,
            up(ends[k]!),
          ],
        ),
      );
    }
    return above.get(crossing);
  }
  // A cleared foot's heel over its old place leaves first, as the forefoot
  // rocker lifts it: risen as far as keeps its ankle within a weightless
  // ankle's dorsiflexion over the shank the foot stood on. Over its new
  // place the heel is above where the set-down key lays it, so the foot
  // lowers onto its place without turning there.
  function heelOver(
    crossing: ISupportTrajectoryCrossing,
    l: number,
    start: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanBodyFitTypes.ITarget {
    const side: AutoMovieHumanSide =
      crossing.contact.part === "leftFoot" ? "left" : "right";
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.sockets[side === "left" ? "heelLeft" : "heelRight"];
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(body, l === 0 ? start : landed!).pose,
    );
    const heel: IAutoMovieVector3 =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
        socket,
        bones[AutoMovieEngineBoneIndex[socket.bone]]!,
      );
    let rise: number = CrawlData.LIFT;
    if (l === 0) {
      const toe: IAutoMovieVector3 = oldPlace(crossing.previous)!;
      const facing: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: toe.x - heel.x,
        y: 0,
        z: toe.z - heel.z,
      });
      const lean: number = shankTilt(
        body,
        bones[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition,
        bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition,
        facing,
      );
      const excess: number = Math.max(
        0,
        lean -
          (AutoMovieEngineAnkleDorsiflexion.unloaded -
            SUPPORT_STEP_DORSAL_MARGIN),
      );
      rise +=
        Math.hypot(toe.x - heel.x, toe.z - heel.z) *
        Math.sin(excess * AutoMovieEngineQuaternion.DEG2RAD);
    }
    return {
      bone: socket.bone,
      point: socket.point,
      goal: { x: heel.x, y: heel.y + rise, z: heel.z },
      axes: ["x", "y", "z"],
    };
  }
  for (let l: number = 0; l < steps; l++) {
    route(l);
    const start: IAutoMovieMotionHumanPosture = keys.at(-1)!.posture;
    const lift: string =
      l === 0 ? `lift${props.index}` : `lift${props.index}Via${l + 1}`;
    seconds += interval;
    push({
      posture: supportKeySolved(
        body,
        // The lift shifts the body onto the supports it keeps. Until the
        // stepping limb sets down those supports alone bear, so each later
        // key of the swing prefers the body as the key before it bore and
        // only the stepping limb travels: in single support the centre of
        // mass stays over the base of support that bears (Winter 1995, Gait
        // Posture 3:193). Preferring a stance's own posture mid-swing swung
        // the trunk back toward the middle in the air (f-small's wall step,
        // 0.11 m of eye out and back within 0.1 s).
        turned(
          l === 0 && !raisedFromTripod
            ? props.preference(props.leaving, start, oldPlace)
            : start,
          l,
        ),
        start,
        kept,
        oldPlace,
        lift,
        props.miss,
        [
          ...props.heels(kept, oldPlace),
          ...shoulders,
          ...crossings.flatMap(
            (
              crossing: ISupportTrajectoryCrossing,
            ): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => {
              const top: IAutoMovieMotionHumanBodyFitTypes.ITarget | null =
                supportContactSwing(
                  form,
                  crossing.contact,
                  oldPlace(crossing.previous),
                  place(crossing.contact),
                  CrawlData.LIFT,
                  over(crossing, l),
                );
              if (top === null) return [];
              // Over a named place no set-down is solved yet to lay the heel
              // above, so it is levelled beneath the raised toe instead.
              if (
                cleared.includes(crossing) &&
                (l === 0 || landed !== undefined)
              )
                return [top, heelOver(crossing, l, start)];
              if (!crossing.contact.part.endsWith("Foot")) return [top];
              // The toe joint's elevation alone leaves the ankle free to
              // point the heel into the floor; level the rigid hindfoot
              // beneath the raised toe.
              return [
                top,
                supportTrajectoryHeel(body, crossing.contact.part, top.goal),
              ];
            },
          ),
        ],
        form,
        false,
        false,
        props.braced,
      ),
      seconds,
      name: lift,
      contacts: kept,
      place: oldPlace,
    });
  }
  route(steps);
  seconds += interval;
  push({
    posture: landed ?? setDown(keys.at(-1)!.posture),
    seconds,
    name: `bear${props.index}`,
    contacts: union,
    place,
  });
  return seconds + props.move / 3;
}

/*
 * Companion types of supportStep.
 */

/*
 * How far short of a weightless ankle's dorsiflexion a lifting foot's heel
 * rise keeps it, degrees: the closed-form shank differs from the fitted one
 * by a few degrees (provisional, as `unloadedFoot`'s margin).
 */
export const SUPPORT_STEP_DORSAL_MARGIN: number = 3;

/*
 * A contact to read on a posture, with its target or null for an unnamed
 * floor place (`supportContact.points`).
 */
export type SupportStepAnchor = readonly ISupportContactPoint[][number];

/*
 * A contact's place lookup.
 */
export type SupportStepPlace = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => IAutoMovieVector3 | null;

/*
 * One step of the support sequence.
 */
export interface ISupportStepProps {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The stance's index.
   */
  index: number;

  /*
   * The keys so far, the last the step's start.
   */
  keys: readonly ISupportPlanKey[];

  /*
   * Appends a key.
   */
  push: (key: ISupportPlanKey) => void;

  /*
   * The staged route, if any.
   */
  trajectory: ISupportTrajectoryTrajectory | undefined;

  /*
   * The stepping foot trajectories by interval, extended in place.
   */
  routes: (ISupportTrajectoryLeg[] | undefined)[];

  /*
   * The contacts that set down anew.
   */
  moved: readonly IAutoMovieMotionHumanSupport.IContact[];

  /*
   * The contact a moved one leaves.
   */
  from: (
    contact: IAutoMovieMotionHumanSupport.IContact,
  ) => IAutoMovieMotionHumanSupport.IContact | undefined;

  /*
   * The contacts that bear through the step.
   */
  kept: readonly IAutoMovieMotionHumanSupport.IContact[];

  /*
   * The stance's new contacts.
   */
  added: readonly IAutoMovieMotionHumanSupport.IContact[];

  /*
   * The stance the step leaves.
   */
  leaving: IAutoMovieMotionHumanSupport.IStance;

  /*
   * The stance it arrives at.
   */
  stance: IAutoMovieMotionHumanSupport.IStance;

  /*
   * The places of the key before.
   */
  oldPlace: SupportStepPlace;

  /*
   * The places of the arriving stance.
   */
  place: SupportStepPlace;

  /*
   * The stance's preferred posture over a key, by its places.
   */
  preference: (
    stance: IAutoMovieMotionHumanSupport.IStance,
    from: IAutoMovieMotionHumanPosture,
    place: SupportStepPlace,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * The trajectory's level-heel goals of the contacts.
   */
  heels: (
    contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
    place: SupportStepPlace,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget[];

  /*
   * The plan's contact forms.
   */
  form: (
    contact: IAutoMovieMotionHumanSupport.IContact,
    aimed: IAutoMovieVector3 | null,
  ) => ISupportContactForm;

  /*
   * How far a contact may miss its target, millimetres.
   */
  miss: number;

  /*
   * Seconds since the start at the step's start.
   */
  seconds: number;

  /*
   * The move's seconds.
   */
  move: number;

  /*
   * Whether both hands brace on a rigid aid frame, so the step's keys keep
   * the body's roll (`supportKey.solved`).
   */
  braced: boolean;
}
