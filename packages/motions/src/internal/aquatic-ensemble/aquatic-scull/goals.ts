import { AutoMovieEngineVector3, AutoMovieEngineQuaternion, AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanAquatic, IAutoMovieMotionHumanPropReader, IAutoMovieAffordance, AutoMovieHumanSide, IAutoMovieMotionPropDrive, IAutoMovieMotionHumanContactWindow, IAutoMovieMotionEvent, IAutoMovieQuaternion, AutoMovieMotionHumanChannel, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanBend, IAutoMovieHumanLimbGoal, IAutoMovieVector3, AutoMovieHumanoidBone, IAutoMovieResolvedBones, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanBendTrunk } from "../../bend-search/prepareHumanBendTrunk";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../../pool-transitions/prepareLiveHumanLegGoal";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePrecisionStrokeSpeed } from "../../precision-strokes/precisionStrokePeak";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IGoals as IAquaticScullGoals } from "./IGoals";
import type { IWanted as IAquaticPropWanted } from "../../aquatic-support/aquatic-prop/IWanted";
import type { IContact as IAquaticPropContact } from "../../aquatic-support/aquatic-prop/IContact";
import { prepareContacts } from "../../aquatic-support/aquatic-prop/prepareContacts";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { prepareScullStretcher } from "../prepare-scull-station/prepareScullStretcher";
import { prepareScullSeatPoint } from "../prepare-scull-station/prepareScullSeatPoint";
import { admitRail } from "./admitRail";
import type { IScullStretcher as IPrepareScullStationScullStretcher } from "../prepare-scull-station/IScullStretcher";
import { SIDES } from "./SIDES";
import { LEAD } from "./LEAD";
import { CROSS } from "./CROSS";
import { RECOVERY_DIP } from "./RECOVERY_DIP";
import { PERIOD } from "./PERIOD";
import type { IStroke } from "./IStroke";
import { bear as aquaticCrewBear } from "../../aquatic-support/aquatic-crew/bear";
import { EXTRACTION } from "./EXTRACTION";
import type { IGrip as IAquaticPropGrip } from "../../aquatic-support/aquatic-prop/IGrip";
import { prepareGrip as aquaticPropPrepareGrip } from "../../aquatic-support/aquatic-prop/prepareGrip";
import { SCULL_CATCH_LEAN as PREPARE_SCULL_STATION_SCULL_CATCH_LEAN } from "../prepare-scull-station/SCULL_CATCH_LEAN";
import { SCULL_FINISH_LEAN as PREPARE_SCULL_STATION_SCULL_FINISH_LEAN } from "../prepare-scull-station/SCULL_FINISH_LEAN";
import { ARC } from "./ARC";
import type { Segment } from "./Segment";
import { prepareSweep } from "./prepareSweep";
import { prepareStroke } from "./prepareStroke";

/*
 * A rower at a named racing-shell station. The rower's cycle drives its actual
 * oar swivels, dips and seat carriage. Crew phase is an authored film offset.
 * The hull's rigid trajectory stays with the placed scene prop.
 */

/**
 * Lay three repeated cycles for one person on their own traveling seat, with
 * anatomically bound handles and footplates. The sequence landmarks use
 * Cuijpers et al. at 26 strokes a minute (doi:10.1111/sms.12800, corrected by
 * doi:10.1111/sms.13507). Oar angles are authored for the shot. These are
 * the stroke's goals, its arms not yet traced (`plan` traces them), read
 * alone by a check of the stroke's pose at an instant.
 * Parameter context: The action's context.
 * Parameter station: The rower's station.
 * Returns: The goal plan and the pace its trajectory is admitted against.
 */
export function goals(
  context: AquaticPostureContext,
  station: IAutoMovieMotionHumanAquatic.Station,
): IAquaticScullGoals {
  const { body, entry, params, offset: start } = context;
  if (params.support === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "support",
      value: null,
      feasible: null,
      reason: "a racing crew station needs its moving shell",
      fix: "name the shell subject in support",
    });
  const prop: IAutoMovieMotionHumanPropReader = context.prop(params.support);
  if (prop.prop.articulate === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: prop.prop.subject,
      reason: "a racing crew station needs a posed seat and sculls",
      fix: "register an articulated shell with the station contacts",
    });
  const subject: string = prop.prop.subject;
  const seatName: string = `${station}Seat`;
  const slideName: string = `${station}Slide`;
  const handles: readonly IAquaticPropWanted[] = [
    { id: `${station}LeftHandle`, kind: "handle" },
    { id: `${station}RightHandle`, kind: "handle" },
  ];
  const entered: Readonly<Record<string, number>> = { [slideName]: 0 };
  // One named contact of the entered shell, for the checks made once.
  function enteredAt(
    id: string,
    kind: IAutoMovieAffordance["kind"],
  ): IAquaticPropContact {
    return prepareContacts(prop, [{ id, kind }])(
      start,
      entered,
    )[0]!;
  }
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const sitting: ReturnType<typeof seatedPrepareRoot> =
    seatedPrepareRoot(body);
  const stretchers: Readonly<
    Record<AutoMovieHumanSide, ReturnType<typeof prepareScullStretcher>>
  > = {
    left: prepareScullStretcher(body, "left"),
    right: prepareScullStretcher(body, "right"),
  };
  const seat: IAquaticPropContact = enteredAt(seatName, "seat");
  const seatPoint: ReturnType<typeof prepareScullSeatPoint> =
    prepareScullSeatPoint(seat.affordance.depth ?? 0);
  const slide: IAquaticPropContact = enteredAt(slideName, "slider");
  const travel: number = admitRail(
    context,
    station,
    seat,
    slide,
    sitting,
    seatPoint(seat.world.translation, seat.world.rotation),
    (side: AutoMovieHumanSide): IPrepareScullStationScullStretcher => {
      const plate: IAquaticPropContact["world"] = enteredAt(
        side === "left" ? `${station}LeftFoot` : `${station}RightFoot`,
        "surface",
      ).world;
      return stretchers[side](plate.translation, plate.rotation);
    },
  );
  const oars = SIDES.flatMap(([, title]) => {
    const sweep: string = `${station}${title}Sweep`;
    const dip: string = `${station}${title}Dip`;
    const lock: IAutoMovieAffordance = enteredAt(sweep, "wheel").affordance;
    const tip: IAutoMovieAffordance = enteredAt(
      `${station}${title}BladeTip`,
      "surface",
    ).affordance;
    enteredAt(dip, "hinge");
    enteredAt(`${station}${title}Handle`, "handle");
    // Start at the hull's reference waterline. Derive each angle from its
    // own lock elevation so the two visible blades can work at equal depth.
    const arm: number = AutoMovieEngineVector3.distance(
      lock.frame.translation,
      tip.frame.translation,
    );
    const immersion: number = (lock.frame.translation.y + 0.01) / arm;
    if (immersion <= 0 || immersion >= 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "station",
        value: station,
        reason: "the scull cannot reach the hull's reference waterline",
        fix: "supply an oarlock and blade tip with reachable immersed travel",
      });
    const atWater: number = (-Math.asin(immersion) * 180) / Math.PI;
    // The handles cross at the middle of the stroke, the left over the
    // right on its higher lock and slightly ahead, away from the body, on
    // the drive and the recovery alike (left over right, left hand leading:
    // Nolte, Rowing Faster, 2nd ed., 2011, sculling technique): the left
    // scull keeps `LEAD` of the stroke back and the right scull advances
    // by the same share. Both meet the same catch and finish.
    const lead: number = title === "Left" ? LEAD : -LEAD;
    // The left hand rides above the right. On the drive its blade dips
    // farther, and on recovery the right blade lifts farther. The left
    // blade can rise throughout recovery even while its handle leads.
    const cross: number = title === "Left" ? -CROSS : 0;
    const feather: number = title === "Left" ? 3.5 : 4.5;
    return [
      [
        sweep,
        (drive: number): number =>
          35 - 56 * (drive - lead * Math.sin(Math.PI * drive)),
      ] as const,
      [
        dip,
        (drive: number, lift: number): number => {
          const crossed: number = cross * Math.sin(Math.PI * drive);
          return (
            atWater +
            (lift === 0
              ? crossed
              : Math.max(RECOVERY_DIP * lift, crossed + feather * lift))
          );
        },
      ] as const,
    ];
  });
  const offset: number = (params.ratio ?? 0) % 1;
  const duration: number = 3 * PERIOD;
  // The seat rides with the legs; the oars with the handle.
  const parts = [
    [slideName, (phase: IStroke): number => phase.legs * travel],
    ...oars.map(
      ([articulation, value]) =>
        [
          articulation,
          (phase: IStroke): number => value(phase.drive, phase.lift),
        ] as const,
    ),
  ] as const;
  const drives: IAutoMovieMotionPropDrive[] = parts.map(
    ([articulation, value]): IAutoMovieMotionPropDrive => ({
      prop: subject,
      articulation,
      start: 0,
      end: 1,
      travel: (t: number): number => value(phaseAt(t)),
    }),
  );
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    aquaticCrewBear(subject, "seat", "seat", 0, 1),
    ...SIDES.flatMap(([side]): IAutoMovieMotionHumanContactWindow[] => [
      // The ball bears on the stretcher (`stretcher`), which the slip and
      // lift audits read, while the heel turns about it.
      {
        ...aquaticCrewBear(subject, `${side}Foot`, "plant", 0, 1),
        socket: "ball",
      },
      {
        part: `${side}Hand`,
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject, carries: false },
      },
    ]),
  ];
  const events: IAutoMovieMotionEvent[] = [];
  for (let cycle: number = 0; cycle <= 3; ++cycle)
    for (const [name, mark] of [
      ["catch", 0],
      ["extract", EXTRACTION],
      ["clear", EXTRACTION + 0.11],
    ] as const) {
      const time: number = (cycle + mark - offset) * PERIOD;
      if (time >= 0 && time < duration)
        events.push({ name: `${name}${cycle + 1}`, time });
    }
  events.push({ name: "relax", time: duration });
  // The articulations the stroke's phase drives, by their ids.
  function driven(phase: IStroke): Record<string, number> {
    const articulation: Record<string, number> = {};
    for (const [id, value] of parts) articulation[id] = value(phase);
    return articulation;
  }
  const handGrips: Record<AutoMovieHumanSide, IAquaticPropGrip> = {
    left: aquaticPropPrepareGrip(body, "left"),
    right: aquaticPropPrepareGrip(body, "right"),
  };
  // The hands wrap the inboard line with the thumbs toward the blade.
  // Reverse the handle frame around its approach and take each hand's
  // natural roll around the shaft. Both turns leave the round contact on
  // the same line. The grip reader expresses its freedom in hand-rest axes.
  const reverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: -1, z: 0 })(180);
  const roll = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  const handTurns: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
    left: AutoMovieEngineQuaternion.multiply(reverse, roll(-120)),
    right: AutoMovieEngineQuaternion.multiply(reverse, roll(120)),
  };
  const exercise: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  const trunkAt: ReturnType<typeof prepareHumanBendTrunk> =
    prepareHumanBendTrunk(body);
  const legGoals: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanLegGoal>
  > = {
    left: prepareHumanLegGoal(body, "left"),
    right: prepareHumanLegGoal(body, "right"),
  };
  const elbows: Record<
    AutoMovieHumanSide,
    ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve>
  > = {
    left: AutoMovieMotionHumanBend.prepareSolve({ body, side: "left" }),
    right: AutoMovieMotionHumanBend.prepareSolve({ body, side: "right" }),
  };
  function prepareShape(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): (t: number, phase: IStroke) => IAutoMovieMotionHumanPosture {
    const leftArm: boolean =
      channels === undefined || channels.includes("leftArm");
    const leftLeg: boolean =
      channels === undefined || channels.includes("leftLeg");
    const rightArm: boolean =
      channels === undefined || channels.includes("rightArm");
    const rightLeg: boolean =
      channels === undefined || channels.includes("rightLeg");
    // The seat sets the root for every demand. Resolve only the foot plates
    // and handles that the requested limb goals use.
    const wanted: IAquaticPropWanted[] = [{ id: seatName, kind: "seat" }];
    function include(
      needed: boolean,
      name: string,
      kind: IAutoMovieAffordance["kind"],
    ): number | undefined {
      return needed
        ? wanted.push({ id: `${station}${name}`, kind }) - 1
        : undefined;
    }
    const leftPlate = include(leftLeg, "LeftFoot", "surface");
    const rightPlate = include(rightLeg, "RightFoot", "surface");
    const leftHandle = include(leftArm, "LeftHandle", "handle");
    const rightHandle = include(rightArm, "RightHandle", "handle");
    const stationAt: ReturnType<typeof prepareContacts> =
      prepareContacts(prop, wanted);
    return function shaped(
      t: number,
      phase: IStroke,
    ): IAutoMovieMotionHumanPosture {
      const { legs, trunk, arms, lift }: IStroke = phase;
      const live: IAquaticPropContact[] = stationAt(
        start + t,
        driven(phase),
      );
      const seat: IAquaticPropContact = live[0]!;
      // The trunk swings from its catch lean forward through vertical to its
      // layback at the finish, where a sculler sits back past the drawn-in
      // hands (Kleshnev, The Biomechanics of Rowing, 2016).
      const lean: number =
        PREPARE_SCULL_STATION_SCULL_CATCH_LEAN +
        (PREPARE_SCULL_STATION_SCULL_FINISH_LEAN - PREPARE_SCULL_STATION_SCULL_CATCH_LEAN) * trunk +
        4 * lift;
      const shape: IAutoMovieMotionHumanPosture = keyed(
        exercise(
          {
            spine: [lean * 0.6, 0, 0],
            chest: [lean * 0.4, 0, 0],
            neck: -lean * 0.4,
          },
          {
            hip: 79 - 22 * legs,
            knee: 113 - 94 * legs,
            shoulder: 72 - 63 * arms,
            raise: 29,
            elbow: 14 + 84 * arms,
          },
        ),
      );
      const posture: IAutoMovieMotionHumanPosture = {
        ...shape,
        ...humanPostureHeadingAngles(seat.world.rotation),
      };
      posture.root = sitting(
        seatPoint(seat.world.translation, seat.world.rotation),
        posture,
      );
      // The elbow searches are prepared on this trunk only when an arm goal
      // is read. Once its arms are traced, the plan's display asks for every
      // channel but the arms, so a displayed frame searches no elbow.
      const trunkOnly: IAutoMovieMotionHumanPosture = {
        ...posture,
        limbs: { ...posture.limbs },
      };
      const shoulders: IAutoMovieMotionHumanBend.ITrunk | undefined =
        leftArm || rightArm ? trunkAt(trunkOnly) : undefined;
      function leg(
        side: AutoMovieHumanSide,
        plate: IAquaticPropContact,
      ): IAutoMovieHumanLimbGoal {
        const foot: IPrepareScullStationScullStretcher = stretchers[side](
          plate.world.translation,
          plate.world.rotation,
        );
        return {
          ...legGoals[side](posture, foot, false),
          contact: foot.contact,
        };
      }
      function arm(
        side: AutoMovieHumanSide,
        handle: IAquaticPropContact,
      ): IAutoMovieHumanLimbGoal {
        const grip: IAquaticPropContact["world"] = handle.world;
        const held = handGrips[side].wrist({
          translation: grip.translation,
          rotation: AutoMovieEngineQuaternion.multiply(
            grip.rotation,
            handTurns[side],
          ),
        });
        return {
          ...held,
          bend: elbows[side]({
            posture: trunkOnly,
            trunk: shoulders,
            point: held.point,
            rotation: held.rotation,
          }),
          elbow: "placed",
        };
      }
      if (leftPlate !== undefined)
        posture.limbs.leftLeg = leg("left", live[leftPlate]!);
      if (leftHandle !== undefined)
        posture.limbs.leftArm = arm("left", live[leftHandle]!);
      if (rightPlate !== undefined)
        posture.limbs.rightLeg = leg("right", live[rightPlate]!);
      if (rightHandle !== undefined)
        posture.limbs.rightArm = arm("right", live[rightHandle]!);
      return posture;
    };
  }

  const legsOnly = prepareShape(["leftLeg", "rightLeg"]);
  const handlesAt: ReturnType<typeof prepareContacts> =
    prepareContacts(prop, handles);
  // Each segment moves the handle by what it carries the shoulders along
  // the handle's own line, read on this shell and body: the legs by the
  // seat's slide, the trunk by its swing, the arms the rest.
  function still(drive: number, legs: number, trunk: number): IStroke {
    return { drive, legs, trunk, arms: 0, lift: 0 };
  }
  function grips(drive: number): IAutoMovieVector3 {
    const live: IAquaticPropContact[] = handlesAt(
      start,
      driven(still(drive, 0, 0)),
    );
    return AutoMovieEngineVector3.prepareLerp(
      live[0]!.world.translation,
      live[1]!.world.translation,
    )(0.5);
  }
  const shoulderBones: readonly AutoMovieHumanoidBone[] = [
    "leftUpperArm",
    "rightUpperArm",
  ];
  const readShoulders = preparePoseBones(body, shoulderBones);
  const resolve = prepareResolveHumanPosture(body);
  function shoulders(legs: number, trunk: number): IAutoMovieVector3 {
    const bones: IAutoMovieResolvedBones = readShoulders(
      resolve(legsOnly(0, still(0, legs, trunk))).pose,
    );
    return AutoMovieEngineVector3.prepareLerp(
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    )(0.5);
  }
  const sweep: IAutoMovieVector3[] = Array.from(
    { length: ARC + 1 },
    (_: unknown, i: number): IAutoMovieVector3 => grips(i / ARC),
  );
  const origin: IAutoMovieVector3 = sweep[0]!;
  const handle: IAutoMovieVector3 =
    AutoMovieEngineVector3.subtract(sweep[ARC]!, origin);
  const reach: number = AutoMovieEngineVector3.length(handle);
  function carried(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
    return Math.max(
      0,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(to, from),
        handle,
      ) /
        (reach * reach),
    );
  }
  const opened: IAutoMovieVector3 = shoulders(0, 0);
  const pushed: IAutoMovieVector3 = shoulders(1, 0);
  const legShare: number = carried(opened, pushed);
  const trunkShare: number = carried(pushed, shoulders(1, 1));
  const whole: number = Math.max(1, legShare + trunkShare);
  const shares: Readonly<Record<Segment, number>> = {
    legs: legShare / whole,
    trunk: trunkShare / whole,
    arms: 1 - (legShare + trunkShare) / whole,
  };
  // The oar sweeps an arc, so the handle's way along its line is no
  // linear share of the sweep: the stroke's share of that way is turned
  // back into the sweep on the shell's own handle, read on a table of it.
  const sweepOf: (ratio: number) => number = prepareSweep(
    sweep.map((point) => carried(origin, point)),
  );
  const strokeAt: ReturnType<typeof prepareStroke> = prepareStroke(shares);
  function phaseAt(t: number): IStroke {
    const phase: IStroke = strokeAt(t / PERIOD + offset);
    return { ...phase, drive: sweepOf(phase.drive) };
  }

  function preparePosture(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const shape = prepareShape(channels);
    return (t: number): IAutoMovieMotionHumanPosture => {
      t = Math.max(0, Math.min(duration, t));
      return shape(t, phaseAt(t));
    };
  }
  const written: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    contacts,
    drives,
    events,
    posture: preparePosture(),
    preparePosture,
  };

  // The strokes' own pace, the handles' fastest speed
  // (precisionStrokePeak), which the arms' one admitted trajectory over the
  // handles (`plan`) is held to.
  const fastest: number = preparePrecisionStrokeSpeed(duration)((t) => {
    const live: IAquaticPropContact[] = handlesAt(
      start + t,
      driven(phaseAt(t)),
    );
    return [
      handGrips.left.wrist(live[0]!.world).point,
      handGrips.right.wrist(live[1]!.world).point,
    ];
  });
  return { plan: written, pace: fastest };
}
