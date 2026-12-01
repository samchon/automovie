import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFloorRest } from "../../posture/internal/prepareHumanFloorRest";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureTrajectory } from "../../posture/internal/prepareHumanPostureTrajectory";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { lieDownBearing } from "./lieDownBearing";
import { lieDownBlend } from "./lieDownBlend";
import { lieDownContacts } from "./lieDownContacts";
import { lieDownFeetBones } from "./lieDownFeetBones";
import { lieDownHips } from "./lieDownHips";
import { lieDownKeys } from "./lieDownKeys";
import { lieDownPelvis } from "./lieDownPelvis";
import { lieDownPins } from "./lieDownPins";
import { lieDownPosedAt } from "./lieDownPosedAt";
import { lieDownRelease } from "./lieDownRelease";
import { lieDownRollSide } from "./lieDownRollSide";
import { lieDownShift } from "./lieDownShift";
import { floorEntryStart } from "./floorEntry";
import { planStand } from "../locomotion/stand";
import { prepareFloorSeat } from "./floorSeat";
import { prepareFloorArmRoom } from "./floorArmRoom";
import { floorArmRoomCount } from "./floorArmRoom";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import type { IPrepareHumanPostureTrajectoryKnot } from "../../posture/internal/IPrepareHumanPostureTrajectoryKnot";
import { prepareMotionClock } from "../internal/prepareMotionClock";
import type { IFloorEntryStart } from "./floorEntry";
import type { FloorSeatKind } from "./floorSeat";
import type { LieDownPinsPins } from "./lieDownPins";
import type { LieDownReleaseRelease } from "./lieDownRelease";
import { humanFootSockets } from "../../posture/internal/humanFootSockets";
import type { IMotionIntervalPrepared } from "../internal/IMotionIntervalPrepared";
import type { IPrepareHumanFloorRestRest } from "../../posture/internal/IPrepareHumanFloorRestRest";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

/*
 * The base plan of a lie down onto the floor (`AutoMovieMotionHumanBase.lieDown`):
 * from the entry through the route's floor postures at their instants, the
 * last held to the act's end.
 *
 * Each posture is a set of joint angles and a whole-body tilt
 * (`lieDownPoses.POSES`), passed through in joint space on minimum-jerk
 * progress between the instants. At every second the body rests on the floor:
 * the root's height puts the lowest collider on it (`prepareHumanFloorRest`).
 * Entered standing, the feet keep their place while the body goes down to the
 * route's first posture: the mean of their bearing soles gives the root path
 * and each foot is fitted to its own stationary socket; the pelvis then stays
 * over the first landing, or its entry place when already on the floor
 * (`floorEntry`). Rolling from supine onto a side turns about the long axis
 * with the dependent heel fixed horizontally. A folded sitting folds its legs
 * over the last stage (`floorSeat`). The plan ends lying, or seated for a
 * sitting position.
 * Parameter context: The occurrence's context.
 * Parameter props: The phases, the start and the route.
 * Returns: The base plan.
 * `parameter` on `route` for an empty route or one ending in a posture on the
 * way, `base` as `floorEntry.start` refuses the entry.
 */
export function motionHumanLieDown<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ILieDown<Instant>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const last: IAutoMovieMotionHumanBase.FloorPosture | undefined =
    props.route.at(-1)?.posture;
  if (last === undefined || WAY.includes(last))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "route",
      value: last ?? "empty",
      feasible: null,
      reason:
        last === undefined
          ? "a lie down passes through at least one floor posture"
          : `a lie down ends lying or sitting, not in the ${last} posture on the way`,
      fix: "end the route in a lying or sitting position",
    });
  const position: IAutoMovieMotionHumanLieDown.Position =
    last as IAutoMovieMotionHumanLieDown.Position;
  const clock: IAutoMovieMotionClock = props.phases.clock;
  const duration: number = props.phases.duration;
  const names: readonly string[] = [
    props.from,
    ...props.route.map((s: IAutoMovieMotionHumanBase.IFloorStage<Instant>) => s.at),
  ];
  const route: readonly [string, string][] = props.route.map(
    (s: IAutoMovieMotionHumanBase.IFloorStage<Instant>): [string, string] => [
      s.posture,
      s.at,
    ],
  );

  // Entered standing, the body goes down the route; entered on the knees or
  // crouched over the hands, from the posture the entry displays
  // (`floorEntry`).
  const { standing, entered }: IFloorEntryStart = floorEntryStart(
    context,
    "lieDown",
    "hips",
    (): IAutoMovieMotionHumanPosture =>
      planStand({ ...context, params: { hold: 1 } }).posture(0),
  );
  const folds: FloorSeatKind | undefined = FOLDED[position];
  const stoodPose: IAutoMovieMotionHumanPosture =
    entered ?? GymnasticsFlight.frozen(body, standing);
  const keys: IAutoMovieMotionHumanLieDown.IPose[] = lieDownKeys({
    entered,
    stoodPose,
    route,
  });
  const blend: ((weight: number) => IAutoMovieMotionHumanPosture["joints"])[] =
    lieDownBlend({ keys });
  const progress: IMotionIntervalPrepared[] = route.map(
    (_: unknown, i: number): IMotionIntervalPrepared =>
      prepareMotionClock(clock, names[i]!, names[i + 1]!),
  );

  // The pelvis's place over the floor, kept as the body goes down.
  const from: IAutoMovieMotionHumanPosture = entered ?? standing;
  const hips: IAutoMovieVector3 = lieDownHips({ from, body });
  const lower: (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
) => IAutoMovieMotionHumanPosture =
    prepareLowerHumanPosture(body);
  const rest: (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IPrepareHumanFloorRestRest =
    prepareHumanFloorRest(body);
  function floor(
    posture: IAutoMovieMotionHumanPosture,
    read: IAutoMoviePoseResolution.Getter,
    project: IAutoMovieMotionHumanPosture.Projection,
  ): number {
    return rest({ ...posture, limbs: {} }, read, project).floor;
  }
  const folded: ((
  posture: IAutoMovieMotionHumanPosture,
  share: number,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture) | undefined =
    folds === undefined ? undefined : prepareFloorSeat(body, folds);

  // Entered standing, the feet stay where they stood while the body goes
  // down to the route's first posture: the root moves so the bearing sockets
  // keep their place, and the pelvis then stays where that first stage set it
  // down.
  const feetBones: ReadonlySet<AutoMovieHumanoidBone> = lieDownFeetBones({
    body,
  });
  const readFeet: (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    StrikingBody.prepareTrunk(body, feetBones);
  const rollSide: AutoMovieHumanSide | undefined = lieDownRollSide({
    position,
  });
  const posedAt: (index: number, u: number) => IAutoMovieMotionHumanPosture =
    lieDownPosedAt({ standing, keys, rollSide, route, blend });

  // The route's time-independent places, prepared once through a fresh exact
  // FK reader and the body's own projection.
  const readAtPlan: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(undefined);
  const projectAtPlan: IAutoMovieMotionHumanPosture.Projection =
    body.projection;

  // The sole socket each foot bears on at the first stage's end, the lowest
  // there, chosen once so the held point never switches; standing entry only.
  const bearing:
    | Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.Socket>
    | undefined =
    entered === null
      ? lieDownBearing({
          readFeet,
          posedAt,
          readAtPlan,
          projectAtPlan,
          body,
        })()
      : undefined;
  const pelvisOf: (
    posed: IAutoMovieMotionHumanPosture,
    read: IAutoMoviePoseResolution.Getter,
    project: IAutoMovieMotionHumanPosture.Projection,
    current?: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ) => IAutoMovieVector3 = lieDownPelvis({ bearing, readFeet, body });
  const stood: IAutoMovieVector3 | undefined =
    entered === null
      ? pelvisOf(posedAt(0, 0), readAtPlan, projectAtPlan)
      : undefined;
  const landed: IAutoMovieVector3 | undefined =
    entered === null
      ? pelvisOf(posedAt(0, 1), readAtPlan, projectAtPlan)
      : undefined;
  const shift: (
    index: number,
    posed: IAutoMovieMotionHumanPosture,
    read: IAutoMoviePoseResolution.Getter,
    project: IAutoMovieMotionHumanPosture.Projection,
    current?: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ) => IAutoMovieVector3 = lieDownShift({ entered, pelvisOf, landed, stood });

  // One raw route key placed on the floor, each foot pinned only on the
  // first descending stage.
  function placed(
    index: number,
    u: number,
    read: IAutoMoviePoseResolution.Getter,
    project: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture {
    if (entered === null && index === 0 && u <= 0) return stoodPose;
    const posed: IAutoMovieMotionHumanPosture = posedAt(index, u);
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posed),
      body.rest.get("hips")!,
    );
    const current: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> | undefined =
      entered === null && index === 0 ? readFeet(posed, read, project) : undefined;
    const moved: IAutoMovieVector3 = shift(index, posed, read, project, current);
    // Entered standing, the entry's root height decays to the rest over the
    // first stage (an inertialized offset, Bollo 2018).
    const decay: number =
      current === undefined
        ? 0
        : (1 - AutoMovieEngineMotionSampling.minimumJerkShare(u)) * stoodOffset!;
    const rooted: IAutoMovieMotionHumanPosture = {
      ...posed,
      root: {
        x: hips.x - offset.x + moved.x,
        y: floor(posed, read, project) + decay,
        z: hips.z - offset.z + moved.z,
      },
    };
    if (index === route.length - 1 && rollSide !== undefined) {
      // During the roll the lower heel bears along with the trunk; turning
      // about the pelvis alone would drag that heel across the ground.
      const now: IAutoMovieVector3 = rollHeelOf(rooted, read, project);
      return {
        ...rooted,
        root: {
          x: rooted.root.x + rollHeel!.x - now.x,
          y: rooted.root.y,
          z: rooted.root.z + rollHeel!.z - now.z,
        },
      };
    }
    if (current === undefined) return rooted;
    return lower(plants!(rooted, current), read);
  }
  // The rolling side's heel of a posture (`rollSide`'s first sole socket).
  function rollHeelOf(
    posture: IAutoMovieMotionHumanPosture,
    read: IAutoMoviePoseResolution.Getter,
    project: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieVector3 {
    return humanFootSockets(body, readFeet(posture, read, project), rollSide!)[0]!
      .point;
  }
  const stoodOffset: number | undefined =
    entered === null
      ? stoodPose.root.y - floor(posedAt(0, 0), readAtPlan, projectAtPlan)
      : undefined;
  const plants: LieDownPinsPins | undefined = lieDownPins({
    entered,
    body,
    readFeet,
    stoodPose,
    readAtPlan,
    projectAtPlan,
    posedAt,
  });
  const rollHeel: IAutoMovieVector3 | undefined =
    rollSide === undefined
      ? undefined
      : rollHeelOf(
          placed(route.length - 2, 1, readAtPlan, projectAtPlan),
          readAtPlan,
          projectAtPlan,
        );
  const release: LieDownReleaseRelease | undefined = lieDownRelease({
    entered,
    body,
    placed,
    readAtPlan,
    projectAtPlan,
  });
  // Each key-to-key blend at a weight, as the posture reads it.
  function keyed(
    index: number,
    w: number,
    read: IAutoMoviePoseResolution.Getter,
    project: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture {
    return entered === null && index === 1 && w < 1
      ? release!(w)
      : placed(index, w, read, project);
  }
  const arms: (
  index: number,
  weight: number,
  keyed: (weight: number) => IAutoMovieMotionHumanPosture,
  read: IAutoMoviePoseResolution.Getter,
  project: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture = prepareFloorArmRoom(
    body,
    route.map(
      (_: readonly [string, string], index: number) =>
        (w: number): IAutoMovieMotionHumanPosture =>
          keyed(index, w, readAtPlan, projectAtPlan),
    ),
    readAtPlan,
    projectAtPlan,
  );
  // A stage's exact posture at a second, every constraint solved: the floor
  // rest, the feet's pins, the rolling heel, each arm's room and a folded
  // sitting's legs. It is read only at the stage's knots.
  function exact(index: number, seconds: number): IAutoMovieMotionHumanPosture {
    const u: number = progress[index]!.progress(seconds);
    const rested: IAutoMovieMotionHumanPosture = arms(
      index,
      u,
      (w: number): IAutoMovieMotionHumanPosture =>
        keyed(index, w, readAtPlan, projectAtPlan),
      readAtPlan,
      projectAtPlan,
    );
    return folded === undefined || index < route.length - 1 || u <= 0
      ? rested
      : folded(rested, u, readAtPlan, projectAtPlan);
  }

  // Each stage is a posture trajectory through its exact postures at evenly
  // spaced seconds, as many as keep every arm within the audit's allowance
  // between two of them (`floorArmRoom.count`), at rest at both ends as the
  // stage's minimum-jerk progress is.
  const starts: number[] = route.map(
    (_: readonly [string, string], i: number): number => clock.at(names[i]!),
  );
  const trajectories: ((seconds: number) => IAutoMovieMotionHumanPosture)[] =
    route.map(
      (
        _: readonly [string, string],
        i: number,
      ): ((seconds: number) => IAutoMovieMotionHumanPosture) => {
        const opens: number = starts[i]!;
        const closes: number = clock.at(names[i + 1]!);
        const n: number =
          closes > opens
            ? floorArmRoomCount(
                body,
                keyed(i, 0, readAtPlan, projectAtPlan),
                keyed(i, 1, readAtPlan, projectAtPlan),
              )
            : 0;
        const knots: IPrepareHumanPostureTrajectoryKnot[] = [];
        for (let j: number = 0; j <= n; j++) {
          const seconds: number =
            n === 0 ? opens : opens + ((closes - opens) * j) / n;
          knots.push({ seconds, posture: exact(i, seconds) });
        }
        return prepareHumanPostureTrajectory(knots);
      },
    );
  function at(seconds: number): IAutoMovieMotionHumanPosture {
    const t: number = Math.min(duration, Math.max(0, seconds));
    let index: number = 0;
    for (let i: number = 0; i < route.length; i++)
      if (t >= starts[i]!) index = i;
    return trajectories[index]!(t);
  }
  const arrived: number = clock.at(names.at(-1)!);
  const settled: number = arrived / duration;
  const sitting: boolean = position.startsWith("sit");
  const contacts: IAutoMovieMotionHumanContactWindow[] = lieDownContacts({
    body,
    posture: at(arrived),
    position,
    sitting,
    settled,
  });
  if (entered === null) {
    const releaseShare: number = clock.at(names[1]!) / duration;
    for (const part of ["leftFoot", "rightFoot"] as const)
      contacts.push({
        part,
        kind: "pivot",
        from: 0,
        to: releaseShare,
        support: { kind: "ground" },
      });
  }
  // Side sitting leans on the left hand.
  if (folds === "side")
    contacts.push({
      part: "leftHand",
      kind: "plant",
      from: settled,
      to: 1,
      support: { kind: "ground" },
    });
  return {
    duration,
    events: [],
    contacts,
    posture: at,
    // Down on the floor the body lies; a lie that stops sitting up is seated.
    base: sitting ? { kind: "seated" } : { kind: "lying" },
  };
}

/*
 * The floor postures on the way down, never a lie's end.
 */
const WAY: readonly IAutoMovieMotionHumanBase.FloorPosture[] = [
  "sit",
  "kneel",
  "quadruped",
];

/*
 * The sittings whose legs `floorSeat` folds.
 */
const FOLDED: Readonly<
  Partial<Record<IAutoMovieMotionHumanLieDown.Position, FloorSeatKind>>
> = {
  sitCrossed: "crossed",
  sitSide: "side",
};
