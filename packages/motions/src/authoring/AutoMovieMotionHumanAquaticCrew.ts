import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRigReader,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPose,
  IAutoMovieMotionSlot,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareResolveHumanTrunk } from "../internal/trunk-pose/prepareResolveHumanTrunk";
import { seated } from "../everyday/internal/seated";
import { sitPlace } from "../everyday/internal/sitPlace";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeadingAngles } from "../internal/body-kinematics/humanPostureHeadingAngles";
import { AutoMovieMotionHumanGrip } from "./AutoMovieMotionHumanGrip";
import { prepareScullStation } from "./internal/prepareScullStation";

/** Contacts for the bow and stroke rowers of a double scull. */
export namespace AutoMovieMotionHumanAquaticCrew {
  /**
   * Bind both stations to one complete stroke of a placed vehicle plan.
   *
   * The vehicle certifies extraction for complete constant-speed strokes in
   * a level speed phase. The command checks limb reach at catch and extraction.
   * Each read places the named contacts through one articulated hull pose.
   * Blade immersion measures the tip against the supplied level water plane.
   *
   * Catch and finish are discrete landmarks of doubles coordination (Cuijpers
   * et al., doi:10.1111/sms.12800, corrected in doi:10.1111/sms.13507).
   *
   * @param props The hull plan, stroke, film placement, waterline and crew.
   * @returns The placed events and both stations' contact reader.
   * @throws {AutoMovieMotionHumanRefusal} For an uncertified stroke, absent
   * or shared site, shared occupant, invalid clock, or unreachable key.
   */
  export function prepareScull<Link extends string>(
    props: IAutoMovieMotionHumanAquaticCrew.IProps<Link>,
  ): IAutoMovieMotionHumanAquaticCrew.IPrepared {
    const { hull, crew, stroke, placement, waterline } = props;
    const catchAt: number | undefined =
      stroke === 0 ? hull.start : instant(hull, `catch${stroke}`);
    const extraction: number | undefined = instant(hull, `extract${stroke}`);
    const nextCatch: number | undefined = instant(hull, `catch${stroke + 1}`);
    if (
      catchAt === undefined ||
      extraction === undefined ||
      nextCatch === undefined ||
      !(catchAt < extraction && extraction < nextCatch)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stroke",
        value: stroke,
        reason: "the hull publishes no complete stroke with an extraction",
        fix: "select a stroke contained in one constant-speed phase",
      });

    const bowId: IAutoMovieMotionHumanAquaticCrew.IStationIdentity =
      stationIdentity(crew.bow);
    const strokeId: IAutoMovieMotionHumanAquaticCrew.IStationIdentity =
      stationIdentity(crew.stroke);
    if (bowId.performer === strokeId.performer)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "crew.stroke",
        value: strokeId.performer,
        reason: "the same performer occupies both stations",
        fix: "name a different performer for the stroke station",
      });

    const { offset, scale } = placement;
    const from: number = offset + scale * catchAt;
    const release: number = offset + scale * extraction;
    const to: number = offset + scale * nextCatch;
    if (!(from < release && release < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "placement",
        value: { offset, scale },
        reason: "the placed catch and extraction seconds are no longer ordered",
        fix: "place the stroke at a positive scale with distinct film seconds",
      });
    const clock: ReturnType<
      typeof AutoMovieEngineMotionSampling.preparePlaybackTime
    > = AutoMovieEngineMotionSampling.preparePlaybackTime({
      source: { start: catchAt, end: nextCatch },
      placement: { offset, scale },
      parent: { start: from, end: to },
      loop: "none",
    });
    if (!clock.success)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "placement",
        value: { offset, scale },
        reason: "the hull clock cannot be placed over this stroke",
        fix: "supply a finite placement of the stroke on the film clock",
      });
    const second: ReturnType<typeof clock.value> = clock.value("after");

    const rig: IAutoMovieArticulatedRigReader<Link> =
      AutoMovieEngineKinematics.prepareArticulatedRig(hull.entity.rig);
    const links: Link[] = [];
    const used: string[] = [];
    function bind(
      id: string,
      kind: IAutoMovieAffordance["kind"],
      role?: IAutoMovieMotionSlot.Role,
    ): SiteRead {
      const site: IAutoMovieSite<Link> | undefined = hull.entity.sites.find(
        (site: IAutoMovieSite<Link>): boolean => site.id === id,
      );
      const at: number = site === undefined ? -1 : rig.bones.indexOf(site.link);
      if (
        used.includes(id) ||
        site?.affordance.kind !== kind ||
        at < 0 ||
        (role !== undefined &&
          !hull.entity.slots.some(
            (slot: IAutoMovieMotionSlot.ISlot): boolean =>
              slot.site === id && slot.roles.includes(role),
          ))
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "hull.site",
          value: `${hull.entity.id}.${id}`,
          reason: `the station needs its own ${kind} site at ${id}`,
          fix: "name a distinct hull site that admits this contact",
        });
      used.push(id);
      links.push(site.link);
      const local: IAutoMovieRigidTransform = {
        position: { ...site.affordance.frame.translation },
        rotation: { ...site.affordance.frame.rotation },
      };
      return {
        depth: site.affordance.depth ?? 0,
        frame: (links: Links): IAutoMovieRigidTransform => {
          const frame: IAutoMovieTransform = links[at]!;
          return AutoMovieEngineRigidTransform.prepareCompose({
            position: frame.translation,
            rotation: frame.rotation,
          })(local);
        },
      };
    }

    const bow: StationRead = prepareStation(bowId, bind, waterline);
    const aft: StationRead = prepareStation(strokeId, bind, waterline);
    const articulation: IAutoMovieArticulatedRigReader.IDemand = rig.demand(
      links,
    );
    const pose: IAutoMovieMotionEntityPlan<Link>["pose"] = hull.pose;
    const entered: IAutoMovieMotionPose<Link> = pose(catchAt);
    const travel: readonly Link[] = Object.keys(entered.travels) as Link[];
    const order: readonly number[] = travel.map((link: Link): number =>
      rig.bones.indexOf(link),
    );
    function place(
      state: IAutoMovieMotionPose<Link>,
    ): IAutoMovieMotionHumanAquaticCrew.IStations<IAutoMovieMotionHumanAquaticCrew.IStationFrame> {
      const values: (number | undefined)[] = [];
      for (let i: number = 0; i < order.length; ++i)
        values[order[i]!] = state.travels[travel[i]!];
      const world: Links = articulation.read(
        undefined,
        {
          translation: state.root.position,
          rotation: state.root.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        values,
        order,
      );
      return { bow: bow(world), stroke: aft(world) };
    }

    const first: ReturnType<typeof place> = place(entered);
    const finish: ReturnType<typeof place> = place(pose(extraction));
    admitReach(crew.bow, first.bow, finish.bow);
    admitReach(crew.stroke, first.stroke, finish.stroke);
    return {
      hull: hull.entity.id,
      crew: { bow: bowId, stroke: strokeId },
      catch: from,
      extraction: release,
      nextCatch: to,
      at: (seconds: number): ReturnType<typeof place> =>
        place(pose(seconds === release ? extraction : second(seconds).time)),
    };
  }
}

/** Native event on a vehicle plan's clock. */
function instant<Link extends string>(
  plan: IAutoMovieMotionEntityPlan<Link>,
  name: string,
): number | undefined {
  return plan.instants.find(
    (event: IAutoMovieMotionEntityPlan.IInstant): boolean =>
      event.name === name,
  )?.time;
}

/** Copy the station identity away from its admission inputs. */
function stationIdentity({
  performer,
  seat,
  leftFoot,
  rightFoot,
  leftGrip,
  rightGrip,
  leftBlade,
  rightBlade,
}: IAutoMovieMotionHumanAquaticCrew.IStation): IAutoMovieMotionHumanAquaticCrew.IStationIdentity {
  return {
    performer,
    seat,
    leftFoot,
    rightFoot,
    leftGrip,
    rightGrip,
    leftBlade,
    rightBlade,
  };
}

/** Bind the seven sites of one station to the prepared world link slots. */
function prepareStation(
  station: IAutoMovieMotionHumanAquaticCrew.IStationIdentity,
  bind: (
    site: string,
    kind: IAutoMovieAffordance["kind"],
    role?: IAutoMovieMotionSlot.Role,
  ) => SiteRead,
  waterline: number,
): StationRead {
  const seat: SiteRead = bind(station.seat, "seat", "seat");
  const seatPoint: ReturnType<typeof prepareScullStation.prepareScullSeatPoint> =
    prepareScullStation.prepareScullSeatPoint(seat.depth);
  const leftFoot: SiteRead = bind(station.leftFoot, "surface");
  const rightFoot: SiteRead = bind(station.rightFoot, "surface");
  const leftGrip: SiteRead = bind(station.leftGrip, "handle", "grip");
  const rightGrip: SiteRead = bind(station.rightGrip, "handle", "grip");
  const leftBlade: SiteRead = bind(station.leftBlade, "surface");
  const rightBlade: SiteRead = bind(station.rightBlade, "surface");
  function blade(
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanAquaticCrew.IBlade {
    return { frame, inWater: frame.position.y < waterline };
  }
  return (links: Links): IAutoMovieMotionHumanAquaticCrew.IStationFrame => {
    const sitting: IAutoMovieRigidTransform = seat.frame(links);
    return {
      seat: sitting,
      seatPoint: seatPoint(sitting.position, sitting.rotation),
      leftFoot: leftFoot.frame(links),
      rightFoot: rightFoot.frame(links),
      leftGrip: leftGrip.frame(links),
      rightGrip: rightGrip.frame(links),
      leftBlade: blade(leftBlade.frame(links)),
      rightBlade: blade(rightBlade.frame(links)),
    };
  };
}

/** Check the wrists and sole balls against the seated body's key reach. */
function admitReach(
  station: IAutoMovieMotionHumanAquaticCrew.IStation,
  first: IAutoMovieMotionHumanAquaticCrew.IStationFrame,
  finish: IAutoMovieMotionHumanAquaticCrew.IStationFrame,
): void {
  const { body } = station;
  const root: ReturnType<typeof seated.prepareRoot> = seated.prepareRoot(body);
  const pose: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, [
      "leftUpperLeg",
      "rightUpperLeg",
      "leftUpperArm",
      "rightUpperArm",
    ]);
  const keys: readonly IAutoMovieResolvedBones[] = [
    pose(posture(first, prepareScullStation.SCULL_CATCH_LEAN)),
    pose(posture(finish, prepareScullStation.SCULL_FINISH_LEAN)),
  ];
  const frames: readonly IAutoMovieMotionHumanAquaticCrew.IStationFrame[] = [
    first,
    finish,
  ];
  const armLength: number = body.measure.upperArm + body.measure.forearm;
  function posture(
    frame: IAutoMovieMotionHumanAquaticCrew.IStationFrame,
    lean: number,
  ): IAutoMovieMotionHumanPosture {
    const heading: ReturnType<typeof humanPostureHeadingAngles> =
      humanPostureHeadingAngles(frame.seat.rotation);
    return {
      ...heading,
      root: root(frame.seatPoint, heading),
      joints: {
        ...body.relaxed,
        spine: [0.6 * lean, 0, 0],
        chest: [0.4 * lean, 0, 0],
      },
      limbs: {},
    };
  }

  for (const side of ["left", "right"] as const) {
    const foot: keyof IAutoMovieMotionHumanAquaticCrew.IStationIdentity = `${side}Foot`;
    const grip: keyof IAutoMovieMotionHumanAquaticCrew.IStationIdentity = `${side}Grip`;
    const footAt: ReturnType<typeof prepareScullStation.prepareScullStretcher> =
      prepareScullStation.prepareScullStretcher(body, side);
    const wristAt: ReturnType<typeof AutoMovieMotionHumanGrip.prepareCylinder> =
      AutoMovieMotionHumanGrip.prepareCylinder(body, side);
    const hip: number = AutoMovieEngineBoneIndex[`${side}UpperLeg`];
    const shoulder: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
    const [near, far] = sitPlace.band(body, side);
    for (const [i, frame] of frames.entries()) {
      const key: IAutoMovieResolvedBones = keys[i]!;
      const ankle: IAutoMovieRigidTransform = frame[foot];
      const wrist: IAutoMovieRigidTransform = frame[grip];
      const distance: number = AutoMovieEngineVector3.distance(
        key[hip]!.worldPosition,
        footAt(ankle.position, ankle.rotation).ankle,
      );
      if (distance < near || distance > far) refuse(foot, i);
      if (
        AutoMovieEngineVector3.distance(
          key[shoulder]!.worldPosition,
          wristAt(wrist.position, wrist.rotation).point,
        ) > armLength
      )
        refuse(grip, i);
    }
  }
  function refuse(
    contact: keyof IAutoMovieMotionHumanAquaticCrew.IStationIdentity,
    key: number,
  ): never {
    const site: string = station[contact];
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      performer: station.performer,
      axis: "hull.site",
      value: site,
      reason: `the seated performer cannot reach ${site} at ${key === 0 ? "the catch" : "extraction"}`,
      fix: "move this site within the performer's seated reach",
    });
  }
}

/** World transforms in rig order. */
type Links = readonly (IAutoMovieTransform | undefined)[];

/** A site bound to its link slot and static affordance depth. */
interface SiteRead {
  depth: number;
  frame(links: Links): IAutoMovieRigidTransform;
}

/** One station's samples from the shared articulated pose. */
type StationRead = (
  links: Links,
) => IAutoMovieMotionHumanAquaticCrew.IStationFrame;
