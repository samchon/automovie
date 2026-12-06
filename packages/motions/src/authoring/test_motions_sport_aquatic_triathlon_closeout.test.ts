import {
  AutoMovieArchetypeBicycle,
  AutoMovieArchetypeTransitionRack,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAquatic,
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanLocomotion,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionVehicle,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { vehicleEntities } from "../../../../tooling/test-runner/src/support/motions/vehicleEntities";

const SUBJECT: string = "athlete";
const BIKE_START: number = 12;
const BIKE_LENGTH: number = 8;
const FIRST_RACK: IAutoMovieVector3 = { x: 2, y: 0, z: 3 };
/**
 * Verify the bicycle leg and the athletic entry states of a triathlon.
 *
 * Scenarios:
 *
 * 1. The moving and stop-and-restart courses share the same finishing rack
 *    and wheel travel, and the mounted rider follows the saddle.
 * 2. A rising and turning seat carries its seat-local contact through
 *    repeated and reversed reads independently of the prop root.
 * 3. Crawl strokes preserve immersion and refuse a direct handoff to a run.
 * 4. A run holds an independently landed entry through the wait and
 *    finishes with the stance centred on the route endpoint. The hip origin
 *    retains its body-specific offset and the entry and finish replay.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe the bicycle courses, seat-local carry and the entry states of the swim and run.
 * @evidence contracts/development/testing.md#behavioral-verification The vehicle, support, swim and travel APIs prepare the authored plans and expose their contacts and playback.
 * @evidence contracts/development/testing.md#independent-expectations Authored distances and speeds give the course times and wheel travel. Model geometry gives the saddle, rack and standing ankle offsets. The route and moving seat give independent world targets.
 */
export function test_motions_sport_aquatic_triathlon_closeout(): void {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  bicycleLeg(body);
  movingSeat(body);
  entryStates(body);
}

const SADDLE_SETBACK: number = 0.135;

/**
 * Pin the bicycle, mounted support and equipment through the course clock.
 *
 * Scenarios:
 *
 * 1. The same road bicycle covers two four-metre legs. The alternate
 *    course brakes to a stop between legs, waits 1.5 s and restarts.
 *    Its placement, grip, pedal and wheel state hold throughout the wait.
 * 2. Both courses reach the same finishing rack frame and wheel travel.
 *    The already-mounted athlete retains the same contact on the saddle on either course, including out-of-order reads.
 */
function bicycleLeg(body: IAutoMovieMotionHumanBody): void {
  const bicycle = AutoMovieArchetypeBicycle.create({}, 7);
  const entity = {
    ...AutoMovieEngineEntity.fromModel(bicycle),
    id: "raceBike",
  };
  const vehicle = AutoMovieArchetypeBicycle.vehicle(bicycle);
  const saddleNose = bicycle.affordance("saddle").frame.translation;
  const entrySeat: IAutoMovieVector3 = {
    x: FIRST_RACK.x + saddleNose.x,
    y: FIRST_RACK.y + saddleNose.y,
    z: FIRST_RACK.z + saddleNose.z - SADDLE_SETBACK,
  };
  const saddleHeight: number = saddleNose.y;
  const rack = AutoMovieArchetypeTransitionRack.create(
    { id: "finishRack", height: saddleHeight },
    7,
  );
  const build = (stopped: boolean): IPlan => {
    const trajectory = vehicleEntities.plan({
      start: { x: FIRST_RACK.x, z: FIRST_RACK.z, heading: 0 },
      time: BIKE_START,
      legs: [
        { kind: "straight", length: 4, ...(stopped ? { pause: 1.5 } : {}) },
        { kind: "straight", length: 4 },
      ],
      ...(stopped ? { speeds: [0, 0] } : { endSpeed: 0 }),
      cruise: 2,
      startSpeed: 0,
      acceleration: 2,
      deceleration: 2,
    });
    const result = AutoMovieMotionVehicle.drive({
      entity,
      trajectory,
      vehicle,
    });
    if (!result.success) throw new Error(result.reason);
    const bike = result.plan;
    const reader = AutoMovieEngineEntity.prepareReader(bike);
    const prop: IAutoMovieMotionHumanPropReader = {
      prop: {
        subject: reader.entity,
        frame: reader.root(bike.start),
        points: {},
      },
      frame: reader.root,
      prepareSite: reader.site,
    };
    return {
      bike,
      reader,
      rider: seatedRider(body, prop, bike.start, bike.end, entrySeat, 0),
    };
  };
  const direct: IPlan = build(false);
  const stopped: IPlan = build(true);
  TestValidator.equals(
    "one bicycle and one performer in both cases",
    [
      direct.reader.entity,
      stopped.reader.entity,
      direct.rider.subject,
      stopped.rider.subject,
    ],
    ["raceBike", "raceBike", SUBJECT, SUBJECT],
  );
  TestValidator.predicate(
    "straight course ends in five seconds, stop-and-restart in seven and a half",
    nclose(direct.bike.end, BIKE_START + 5, 1e-9) &&
      nclose(stopped.bike.end, BIKE_START + 7.5, 1e-9),
  );

  // A four-metre leg from rest to rest has one second each of ramp up,
  // steady cruise and ramp down at the authored 2 m/s and 2 m/s².
  const stop: number = BIKE_START + 3;
  const atStop = stopped.bike.pose(stop);
  const resumed = stopped.bike.pose(stop + 1.5);
  TestValidator.predicate(
    "the pause starts and ends at the middle course mark",
    vclose(atStop.root.position, { x: FIRST_RACK.x, y: 0, z: FIRST_RACK.z + 4 }) &&
      vclose(resumed.root.position, atStop.root.position) &&
      stopped.bike.pose(stop + 2).root.position.z > atStop.root.position.z,
  );
  for (const film of [stop + 1, stop + 1.5, stop + 0.5, stop + 1]) {
    const now = stopped.bike.pose(film);
    TestValidator.predicate(
      "the bike holds its frame and articulation through the wait",
      vclose(now.root.position, atStop.root.position) &&
        qclose(now.root.rotation, atStop.root.rotation) &&
        (["frontSpin", "rearSpin", "crank"] as const).every((link) =>
          nclose(now.travels[link]!, atStop.travels[link]!, 1e-8),
        ),
    );
    for (const site of [
      "leftGrip",
      "rightGrip",
      "leftPedal",
      "rightPedal",
    ] as const) {
      const read = stopped.reader.site(site);
      TestValidator.predicate(
        `${site} keeps its world frame during the pause`,
        vclose(read(film).position, read(stop).position) &&
          qclose(read(film).rotation, read(stop).rotation),
      );
    }
  }

  for (const [{ bike, reader, rider }, distanceAtMidRead] of [
    [direct, 6],
    [stopped, 4],
  ] as const) {
    const end = bike.pose(bike.end);
    const radius: number = bicycle.dimensions.wheelDiameter! / 2;
    const turns: number = BIKE_LENGTH / (2 * Math.PI * radius);
    const whole: number = Math.floor(turns);
    const phase: number = turns - whole;
    const dock: IAutoMovieVector3 = {
      x: FIRST_RACK.x,
      y: 0,
      z: FIRST_RACK.z + BIKE_LENGTH,
    };
    TestValidator.predicate(
      "the same upright bike finishes eight metres down the lane",
      vclose(end.root.position, dock),
    );
    for (const link of ["frontSpin", "rearSpin"] as const) {
      const cycle = reader.cycle(`spin:${link}`)!;
      TestValidator.predicate(
        `${link} has the expected whole turns and wrapped travel`,
        cycle.count(bike.end) === whole &&
          nclose(cycle.phase(bike.end), phase) &&
          nclose(end.travels[link]!, 360 * phase),
      );
    }
    const saddle = reader.site("saddle");
    const rackOrigin: IAutoMovieVector3 = {
      x: dock.x,
      y: dock.y,
      z: dock.z + saddleNose.z,
    };
    const bar = AutoMovieEngineVector3.add(
      rackOrigin,
      rack.affordance("bar").frame.translation,
    );
    TestValidator.predicate(
      "the finishing saddle nose meets the rack bar and holds its position",
      vclose(saddle(bike.end).position, bar) &&
        vclose(saddle(bike.end + 1).position, bar),
    );
    TestValidator.equals<readonly IAutoMovieMotionHumanPreparedContact[]>(
      "the mounted leg bears on the same named saddle",
      rider.motion.contacts,
      [
        {
          part: "seat",
          kind: "seat",
          start: 0,
          end: 1,
          support: {
            kind: "prop",
            subject: "raceBike",
            point: "saddle",
            carries: false,
          },
        },
      ],
    );
    // Both courses travel one metre in the first second. At 3.5 s the
    // direct course has cruised for another 2.5 s and the other is parked.
    for (const [film, distance] of [
      [BIKE_START, 0],
      [bike.end, BIKE_LENGTH],
      [BIKE_START + 3.5, distanceAtMidRead],
      [BIKE_START + 1, 1],
      [bike.end, BIKE_LENGTH],
    ] as const) {
      TestValidator.predicate(
        `the rider's seat follows the saddle at film second ${film}`,
        vclose(rider.seatAt(film), {
          ...entrySeat,
          z: entrySeat.z + distance,
        }),
      );
    }
  }
}

/** Keep the seat-local contact as the seat rises and turns. */
function movingSeat(body: IAutoMovieMotionHumanBody): void {
  const start: number = 23;
  const yaw: (degrees: number) => IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const root: IAutoMovieRigidTransform = {
    position: { x: -3, y: 0, z: 7 },
    rotation: yaw(0),
  };
  const prop: IAutoMovieMotionHumanPropReader = {
    prop: { subject: "movingSeat", frame: root, points: {} },
    frame: (): IAutoMovieRigidTransform => root,
    prepareSite(site: string): (film: number) => IAutoMovieRigidTransform {
      if (site !== "saddle") throw new Error(`Unknown site ${site}`);
      return (film: number): IAutoMovieRigidTransform => {
        const elapsed: number = film - start;
        return {
          position: { x: -3, y: 1.2 + 0.125 * elapsed, z: 7 },
          rotation: yaw(90 + 45 * elapsed),
        };
      };
    },
  };
  // At 90 degrees the rearward offset points along -X. At 135 degrees it
  // splits evenly between -X and +Z. At 180 degrees it points along +Z.
  const diagonal: number = 0.135 / Math.SQRT2;
  const first: IAutoMovieVector3 = { x: -3.135, y: 1.2, z: 7 };
  const middle: IAutoMovieVector3 = {
    x: -3 - diagonal,
    y: 1.325,
    z: 7 + diagonal,
  };
  const last: IAutoMovieVector3 = { x: -3, y: 1.45, z: 7.135 };
  const rider: IRider = seatedRider(body, prop, start, start + 2, first, 90);
  for (const [elapsed, expected] of [
    [0, first],
    [2, last],
    [1, middle],
    [0, first],
    [2, last],
    [1, middle],
  ] as const) {
    const actual: IAutoMovieVector3 = rider.seatAt(start + elapsed);
    const gap: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(actual, expected),
    );
    TestValidator.predicate(
      `the rising and turning saddle carries the rider's seat at ${elapsed} s (gap ${gap} m)`,
      gap <= AutoMovieEngineFilmTolerance.SITE,
    );
  }
}

/**
 * Exercise the shallow-water and already-landed entry states of the athlete.
 *
 * Scenarios:
 *
 * 1. Two final crawl strokes keep the wetted athlete immersed, with no dry
 *    plants. A direct handoff to a land run refuses that base, even at the last
 *    stroke's end.
 * 2. From an independently landed entry, the run waits at rest and settles
 *    with both feet supporting it at the route endpoint. Seeking back to the
 *    start and forward to the finish repeats both positions.
 */
function entryStates(body: IAutoMovieMotionHumanBody): void {
  const water: number = 0.45;
  const swimContext = motionActionContext<AutoMovieMotionHumanAquatic.ISurfaceInPlace>(
    body,
    { kind: "frontCrawl", cycles: 2, water },
    {
      subject: SUBJECT,
      offset: 3,
      posture: {
        root: { x: 1.5, y: water, z: -1 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints: body.relaxed,
      },
      base: { kind: "immersed" },
      supports: [],
    },
  );
  const swim = AutoMovieMotionHumanAquatic.surfaceInPlace(swimContext);
  TestValidator.equals(
    "the final strokes keep immersion without dry plants",
    { base: swim.ends, contacts: swim.contacts },
    { base: { kind: "immersed" }, contacts: [] },
  );
  const swimEnd = AutoMovieMotionHumanEvaluator.prepareRead(body, swim)(
    outgoingSecond(swim.end),
    [],
    undefined,
    swimContext.entry.posture,
  );
  const fromWater = motionActionContext<AutoMovieMotionHumanLocomotion.ITravel>(
    body,
    {
      mode: "run",
      path: [{ x: 1.5, y: 0, z: 5 }],
      seconds: 8,
      hold: 0.2,
    },
    {
      subject: SUBJECT,
      offset: swimContext.offset + swim.end,
      posture: swimEnd,
      base: swim.ends!,
      supports: [],
    },
  );
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanLocomotion.travel(fromWater),
  );
  TestValidator.equals(
    "a run needs the intervening support transfer",
    [refusal?.kind, refusal?.axis],
    ["base", "base"],
  );

  const from: IAutoMovieVector3 = { x: 2.8, y: 0, z: 11 };
  const to: IAutoMovieVector3 = { x: 2.8, y: 0, z: 15 };
  const wait: number = 0.25;
  const landed = motionActionContext<AutoMovieMotionHumanLocomotion.ITravel>(
    body,
    { mode: "run", path: [to], wait, seconds: 8, hold: 0.25 },
    { subject: SUBJECT, offset: 20, at: from },
  );
  const run = AutoMovieMotionHumanLocomotion.travel(landed);
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, run);
  const readRun = (t: number): IAutoMovieMotionHumanPosture =>
    read(t, [], undefined, landed.entry.posture);
  const last: number = outgoingSecond(run.end);
  const start = readRun(0);
  const finish = readRun(last);
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  TestValidator.predicate(
    "an already landed athlete holds the entered hip origin through the wait",
    vclose(start.root, landed.entry.posture.root, tolerance) &&
      vclose(readRun(wait / 2).root, landed.entry.posture.root, tolerance),
  );

  const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const shown = feet.map(display(finish));
  const left = shown[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  const right = shown[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
  TestValidator.predicate(
    "the displayed ankle midpoint reaches the authored route endpoint",
    nclose((left.x + right.x) / 2, to.x, tolerance) &&
      nclose((left.z + right.z) / 2, to.z, tolerance),
  );

  // On this +Z course the closing stance centres the rest ankles on the
  // route point. The rig origin is behind that point by their rest offset.
  const restLeft = body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const restRight = body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  const expectedX: number = to.x - (restLeft.x + restRight.x) / 2;
  const expectedZ: number = to.z - (restLeft.z + restRight.z) / 2;
  TestValidator.predicate(
    `the final hip origin is (${expectedX}, ${expectedZ}) on the ground plane`,
    nclose(finish.root.x, expectedX, tolerance) &&
      nclose(finish.root.z, expectedZ, tolerance),
  );
  TestValidator.predicate(
    "seeking backward and forward repeats the entry and final hip origins",
    vclose(readRun(0).root, start.root, 1e-9) &&
      vclose(readRun(last).root, finish.root, 1e-9),
  );
  TestValidator.predicate(
    "the run records footfalls and both final ground support windows",
    run.events.some(({ name }) => /HeelStrike\d+$/.test(name)) &&
      (["leftFoot", "rightFoot"] as const).every((foot) =>
        run.contacts.some(
          (contact) =>
            contact.part === foot &&
            contact.support.kind === "ground" &&
            contact.start < 1 &&
            nclose(contact.end, 1, 1e-9),
        ),
      ),
  );
}

/** The mounted interval and its bicycle share the bike's film seconds. */
interface IPlan {
  bike: IAutoMovieMotionEntityPlan;
  reader: IAutoMovieMotionEntityReader;
  rider: IRider;
}

/** A seated rider's plan and displayed contact in film seconds. */
interface IRider {
  subject: string;
  motion: IAutoMovieMotionHumanPrepared;
  seatAt(film: number): IAutoMovieVector3;
}

/** Prepare the carried base of an already-seated athlete. */
function seatedRider(
  body: IAutoMovieMotionHumanBody,
  prop: IAutoMovieMotionHumanPropReader,
  start: number,
  end: number,
  seat: IAutoMovieVector3,
  yaw: number,
): IRider {
  const socket: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["seat"] =
    body.surfaces.sockets.seat;
  const index: number = AutoMovieEngineBoneIndex[socket.bone];
  const bones: ReturnType<typeof body.poseResolution.prepareBones> =
    body.poseResolution.prepareBones([socket.bone]);
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    socket,
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  function seatOf(pose: IAutoMoviePose): IAutoMovieVector3 {
    return place(bones.map(pose)[index]!).point;
  }

  // Set the seated rig origin from the socket, which lies above the origin.
  const seated: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: 0,
    roll: 0,
    joints: {
      ...body.relaxed,
      leftUpperLeg: [75, 0, 0],
      rightUpperLeg: [75, 0, 0],
    },
    limbs: {},
  };
  const entered: IAutoMovieMotionHumanPosture = {
    ...seated,
    root: AutoMovieEngineVector3.subtract(seat, seatOf(display(seated))),
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(
      body,
      {},
      {
        subject: SUBJECT,
        offset: start,
        posture: entered,
        base: { kind: "seated" },
        supports: [],
      },
    ),
    prop: (id: string): IAutoMovieMotionHumanPropReader => {
      if (id !== prop.prop.subject) throw new Error(`Unknown prop ${id}`);
      return prop;
    },
  };
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [{ name: "ride", length: end - start, fixed: true, event: false }],
    },
  );
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.ride(
    context,
    {
      phases,
      site: { type: "site", entity: prop.prop.subject, site: "saddle" },
      share: 0,
      posture: "seat",
    },
  );
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts: [] });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const last: number = outgoingSecond(motion.end);
  return {
    subject: context.subject,
    motion,
    seatAt(film: number): IAutoMovieVector3 {
      const time: number = Math.min(film - start, last);
      return seatOf(display(read(time, [], undefined, entered)));
    },
  };
}

/** Read the outgoing pose inside the evaluator's half-open action window. */
function outgoingSecond(end: number): number {
  return end - Number.EPSILON * end;
}
