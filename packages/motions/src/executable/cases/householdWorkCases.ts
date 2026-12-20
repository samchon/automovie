import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import {
  AutoMovieArchetypeCraftTool,
  AutoMovieArchetypeInfant,
} from "@automovie/archetypes";

import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanStandingTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanFloor } from "../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { toolCaseContact } from "./internal/toolCaseContact";

/*
 * The work and care rows of the household family (`AutoMovieMotionHumanTasks`),
 * each from quiet standing with its tools first taken up from a bench beside
 * the right hand (the left hand's beside the left), or from lying or kneeling:
 *
 * - `household-infant`: an infant taken up by its seat and cradled, rocked;
 * - `household-paint`: a brush drawn 15 cm along a wall at chest height;
 * - `household-hoe`: a hoe lowered into a bed ahead, pulled 20 cm and lifted;
 * - `household-brick`: a brick bedded on a course at waist height and let go;
 * - `household-bandage`: a roll passed 12 cm round a post ahead;
 * - `household-sew`: a needle passed through cloth on the counter;
 * - `household-knit`: the right needle's stitch worked off the left needle;
 * - `household-plank`: a plank carried 0.6 m between two people;
 * - `household-under-car`: lying on the back, a hand raised 0.37 m to the
 *   underside of a car;
 * - `household-cpr`: kneeling, both palms set on a chest ahead and below;
 * - `household-chest`: lying on the back, the sternum pressed 25 mm by
 *   another's hands.
 *
 * Every case reports the standard everyday verdicts (foot slip and range of
 * motion). Each held prop's path is drawn as a trail (green).
 * Parameter who: The body.
 * Parameter suffix: The case names' suffix.
 * Parameter only: Select by full case name before preparing the performance.
 * Returns: The cases.
 */
export function* householdWorkCases(
  who: FamilyCaseKit.IBody,
  suffix: string,
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> {
  const m = who.body.measure;
  const bench: number = m.shoulderHeight - m.upperArm - 0.15;
  const right: IAutoMovieVector3 = { x: -0.25, y: bench, z: 0.3 };
  const left: IAutoMovieVector3 = { x: 0.25, y: bench, z: 0.3 };
  const stand = (c: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
    c.play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    });
  const take = (
    c: AutoMovieMotionHumanChain,
    prop: string,
    handle: string,
    hand: "left" | "right",
  ) =>
    c.play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop, handle, hand },
    });
  const resting: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "resting",
    requireArchetypeFixture(
      AutoMovieArchetypeCraftTool.create({ kind: "knittingNeedle" }),
    ),
    { at: left, yaw: 0 },
  );
  const working: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "tool",
    requireArchetypeFixture(
      AutoMovieArchetypeCraftTool.create({ kind: "knittingNeedle" }),
    ),
    { at: right, yaw: 0 },
  );
  // Cross the two shafts at a right angle, symmetrically before the chest.
  // The provisional work point is at elbow height, half a metre forward.
  const crossing: IAutoMovieVector3 = {
    x: 0,
    y: m.shoulderHeight - m.upperArm,
    z: 0.5,
  };
  const turn: ReturnType<typeof AutoMovieGeometryQuaternion.prepareAxisAngle> =
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const leftTurn: IAutoMovieQuaternion = turn(-45);
  const ready: IAutoMovieVector3 = { x: 0.02, y: 0.03, z: -0.04 };
  const opened: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    crossing,
    AutoMovieGeometryQuaternion.rotateVector(leftTurn, ready),
  );
  function present(
    tool: IAutoMovieMotionHumanProp,
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): AutoMovieMotionHumanHandling.IBringHand {
    return {
      prop: tool.subject,
      site: "tip",
      target: {
        type: "world",
        transform: {
          position,
          rotation: AutoMovieGeometryQuaternion.multiply(
            rotation,
            siteRotation(tool, "tip"),
          ),
        },
      },
    };
  }
  const tilt: ReturnType<typeof AutoMovieGeometryQuaternion.prepareAxisAngle> =
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const hoe: IAutoMovieMotionHumanProp = slim(
    "tool",
    right,
    1.1,
    0.016,
    "tip",
    tilt(140),
  );
  const raised: IAutoMovieVector3 = { x: -0.15, y: 0.15, z: 1 };
  const brick: IAutoMovieMotionHumanProp = slim(
    "tool",
    right,
    0.2,
    0.02,
    "base",
  );
  const lie = (c: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
    c.play({
      name: "lieDown",
      template: AutoMovieMotionHumanFloor.lieDown,
      params: { kind: "supine", hold: 0.5 },
    });
  const rows: IWorkRow[] = [
    {
      row: "infant",
      props: [
        AutoMovieMotionHumanObject.prop(
          "infant",
          requireArchetypeFixture(AutoMovieArchetypeInfant.create()),
          { at: right, yaw: 0 },
        ),
      ],
      chain: (c) =>
        take(stand(c), "infant", "seat", "right").play({
          name: "holdInfant",
          template: AutoMovieMotionHumanTasks.holdInfant,
          params: { prop: "infant", approachSeconds: 0.9, holdSeconds: 2, sway: { amplitude: 0.03, period: 1.2 } },
        }),
    },
    {
      row: "paint",
      props: [
        AutoMovieMotionHumanObject.prop(
          "tool",
          requireArchetypeFixture(AutoMovieArchetypeCraftTool.create({ kind: "paintbrush" })),
          { at: right, yaw: 0 },
        ),
      ],
      chain: (c) =>
        take(stand(c), "tool", "grip", "right").play({
          name: "paintStroke",
          template: AutoMovieMotionHumanTasks.paintStroke,
          params: {
            brush: "tool",
            tip: "tip",
            surface: wall(-0.15, m.chestHeight, 0.55),
            path: { type: "polyline", points: [{ x: 0.05, y: 0, z: 0 }, { x: -0.1, y: 0, z: 0.02 }] },
            seconds: 0.9,
          },
        }),
    },
    {
      row: "hoe",
      // Take the shaft from its rack, step beside the bed so the pull
      // clears the hip, then present the blade above the first cut.
      props: [hoe],
      chain: (c) =>
        stand(c).play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "tool", handle: "grip", hand: "right", use: { tip: "tip", line: "forearm" } },
        }).play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: {
            to: { x: m.shoulderHalfWidth, y: 0, z: right.z },
            facing: { type: "yaw", yaw: 0 },
          },
        }).play({
          name: "bring",
          template: AutoMovieMotionHumanHandling.bring,
          // Provisional working stance: shaft 60 degrees below horizontal,
          // handle turned a quarter turn so the gripping face points inward.
          params: { hands: { right: present(hoe, raised, AutoMovieGeometryQuaternion.multiply(tilt(150), turn(90))) } },
        }).play({
          name: "hoeBed",
          template: AutoMovieMotionHumanTasks.hoeBed,
          params: {
            hoe: "tool",
            blade: "tip",
            bed: level(-0.15, 0, 0.9),
            raised: { x: 0, y: 0.15, z: 0.1 },
            bite: { x: 0, y: 0, z: 0.1 },
            pullEnd: { x: 0, y: 0, z: -0.1 },
            lifted: { x: 0, y: 0.1, z: -0.12 },
            lowerSeconds: 0.4,
            pullSeconds: 0.6,
            liftSeconds: 0.4,
          },
        }),
    },
    {
      row: "brick",
      props: [brick],
      chain: (c) =>
        take(stand(c), "tool", "grip", "right").play({
          name: "setBrick",
          template: AutoMovieMotionHumanTasks.setBrick,
          params: {
            brick: "tool",
            side: "right",
            beddingSite: "base",
            // The course seats the brick as it lay on the bench: its bedding
            // face's frame, level, at waist height ahead.
            course: {
              type: "world",
              transform: {
                position: { x: -0.15, y: m.waistHeight - 0.1, z: 0.45 },
                rotation: AutoMovieGeometryQuaternion.multiply(brick.frame.rotation, siteRotation(brick, "base")),
              },
            },
            approachSeconds: 0.8,
            bedSeconds: 0.3,
            withdrawSeconds: 0.5,
          },
        }),
    },
    {
      row: "bandage",
      props: [slim("tool", right, 0.08, 0.018, "tip")],
      chain: (c) =>
        take(stand(c), "tool", "grip", "right").play({
          name: "wrapBandage",
          template: AutoMovieMotionHumanTasks.wrapBandage,
          params: {
            roll: "tool",
            site: "tip",
            limb: level(-0.05, m.waistHeight + 0.05, 0.4),
            path: { type: "polyline", points: [{ x: 0.05, y: 0, z: -0.04 }, { x: -0.03, y: 0, z: -0.04 }, { x: -0.05, y: 0, z: 0.02 }] },
            seconds: 1.2,
          },
        }),
    },
    {
      row: "sew",
      // A needle in a holder thick enough for a grip, its tip 0.12 m ahead.
      props: [slim("tool", right, 0.12, 0.008, "tip")],
      chain: (c) =>
        take(stand(c), "tool", "grip", "right").play({
          name: "sewStitch",
          template: AutoMovieMotionHumanTasks.sewStitch,
          params: {
            needle: "tool",
            tip: "tip",
            fabric: level(-0.1, bench + 0.05, 0.35),
            ready: { x: 0, y: 0.02, z: 0 },
            pierced: { x: 0, y: -0.003, z: 0.005 },
            underFabric: { x: 0, y: -0.006, z: 0.012 },
            emerged: { x: 0, y: 0, z: 0.02 },
            drawn: { x: 0, y: 0.06, z: 0.05 },
            insertSeconds: 0.3,
            passSeconds: 0.3,
            emergeSeconds: 0.3,
            drawSeconds: 0.4,
            side: "right",
            digits: [{ time: "pierced", digits: [{ type: "pose", digit: "middle", flexion: [8, 4, 2] }], event: "pinchAdjusted" }],
          },
        }),
    },
    {
      row: "knit",
      props: [resting, working],
      chain: (c) =>
        stand(c).play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "resting", handle: "grip", hand: "left", use: { tip: "tip", line: "forearm" } },
        }).play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "tool", handle: "grip", hand: "right", use: { tip: "tip", line: "forearm" } },
        }).play({
          name: "bring",
          template: AutoMovieMotionHumanHandling.bring,
          params: {
            hands: {
              left: present(resting, crossing, leftTurn),
              right: present(working, opened, turn(45)),
            },
          },
        }).play({
          name: "knitStitch",
          template: AutoMovieMotionHumanTasks.knitStitch,
          params: {
            needle: "tool",
            tip: "tip",
            restingNeedle: { type: "held", prop: "resting" },
            // About the resting needle's tip, in its frame (its shaft runs
            // along +Z): in behind the front stitch, wrapped, drawn back
            // through and slipped off past the tip.
            ready: near(resting, ready),
            inserted: near(resting, { x: 0, y: 0.005, z: -0.02 }),
            wrapped: near(resting, { x: 0.008, y: 0.01, z: -0.018 }),
            drawn: near(resting, { x: 0, y: 0.02, z: -0.03 }),
            slipped: near(resting, { x: 0, y: 0.04, z: 0.01 }),
            insertSeconds: 0.3,
            wrapSeconds: 0.3,
            drawSeconds: 0.3,
            slipSeconds: 0.3,
            side: "right",
            digits: [{ time: "wrapped", digits: [{ type: "pose", digit: "index", flexion: [10, 5, 2] }], event: "yarnGuided" }],
          },
        }),
    },
    {
      row: "under-car",
      props: [],
      chain: (c) =>
        lie(c).play({
          name: "workUnderCar",
          template: AutoMovieMotionHumanTasks.workUnderCar,
          params: {
            side: "right",
            // The car's underside above the right shoulder, a forearm and a
            // half over the lying chest.
            target: aboveSternum({ x: -m.shoulderHalfWidth, y: 1.5 * m.forearm, z: 0 }),
            approachSeconds: 0.8,
            holdSeconds: 0.6,
            withdrawSeconds: 0.8,
          },
        }),
    },
    {
      row: "cpr",
      props: [],
      chain: (c) =>
        stand(c)
          .play({ name: "kneelSit", template: AutoMovieMotionHumanStandingTransitions.kneelSit, params: {} })
          .play({
            name: "cprReach",
            template: AutoMovieMotionHumanTasks.cprReach,
            params: {
              // A chest on the floor ahead of the knees, below the shoulders.
              leftPalm: aboveSternum({ x: 0.02, y: -0.35, z: 0.4 }),
              rightPalm: aboveSternum({ x: -0.02, y: -0.34, z: 0.4 }),
              reachSeconds: 0.7,
              holdSeconds: 0.5,
            },
          }),
    },
    {
      row: "chest",
      props: [
        {
          subject: "press",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
          points: {},
          motion: (t: number): IAutoMovieRigidTransform => ({
            position: { x: 0, y: -0.0125 * (1 - Math.cos(2 * Math.PI * 1.8 * t)), z: 0 },
            rotation: IDENTITY,
          }),
        },
      ],
      chain: (c) =>
        lie(c).play({
          name: "cprChestResponse",
          template: AutoMovieMotionHumanTasks.cprChestResponse,
          params: { by: { type: "root", entity: "press" }, depth: 0.025, seconds: 2 },
        }),
    },
  ];
  for (const { row, props, chain } of rows) {
    const name: string = `household-${row}${suffix}`;
    if (only !== undefined && !only(name)) continue;
    const refusals: IMotionCaptureCase[] = [];
    const performance: IAutoMovieMotionHumanPerformance.IView | null = FamilyCaseKit.attempt(
      refusals,
      name,
      (): IAutoMovieMotionHumanPerformance.IView =>
        FamilyCaseKit.perform(
          "household",
          [{ subject: "a", body: who.body }],
          chain(AutoMovieMotionHumanChain.subject("a")).node,
          props,
        ),
    );
    if (performance === null) {
      yield* refusals;
      continue;
    }
    yield {
      name,
      times: FamilyCaseKit.times(performance, 0.25, []),
      performers: [FamilyCaseKit.figure(performance, who.man)],
      solids: props.map((
        prop: IAutoMovieMotionHumanProp,
      ): IMotionCaptureCase.ISolid =>
        FamilyCaseKit.solid(performance, prop, prop.subject === "resting" ? 0x176fa8 : 0xb57020),
      ),
      trails: props
        .filter((p) => p.motion === undefined)
        .map((p) => {
          const frameOf = performance.prop(p.subject);
          const points: IAutoMovieVector3[] = [];
          for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24)
            points.push(frameOf(t).position);
          return { color: 0x40a040, points };
        }),
      verdicts: [
        ...everydayVerdicts.standard(performance, "a", who.body),
        ...(row === "hoe" ? hoeVerdicts(performance, hoe, raised) : []),
        ...(row === "knit" ? needleVerdicts(performance, resting, working, crossing) : []),
      ],
    };
  }
  // Two people carry a plank by its ends.
  {
    const name: string = `household-plank${suffix}`;
    if (only !== undefined && !only(name)) return;
    const distance: number = 0.6;
    // Carry abreast with the inside hand at each end. Each grip lies
    // straight ahead of its shoulder, midway between waist and shoulder,
    // and the palms oppose one another along the plank's long axis.
    const half: number = 0.5;
    const radius: number = 0.03;
    const grip: number = half - 0.05;
    const station: number = grip + m.shoulderHalfWidth;
    const departure: IAutoMovieRigidTransform = {
      position: {
        x: 0,
        y: (m.waistHeight + m.shoulderHeight) / 2,
        z: 0.36,
      },
      rotation: IDENTITY,
    };
    const ends: IAutoMovieMotionHumanProp = {
      subject: "plank",
      frame: departure,
      points: {},
      shapes: [
        {
          id: "body",
          material: "wood",
          kind: "capsule",
          radius,
          halfLength: half - radius,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
              90,
            ),
          },
        },
      ],
      affordances: [
        toolCaseContact(
          "left",
          "bar",
          { x: grip, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: -1, y: 0, z: 0 },
          { aperture: 2 * radius, symmetry: "round" },
        ),
        toolCaseContact(
          "right",
          "bar",
          { x: -grip, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 1, y: 0, z: 0 },
          { aperture: 2 * radius, symmetry: "round" },
        ),
      ],
    };
    const params: AutoMovieMotionHumanTasks.ICarryWorkLoad = {
      load: ends.subject,
      frame: level(0, 0, 0),
      departure,
      arrival: {
        ...departure,
        position: { ...departure.position, z: departure.position.z + distance },
      },
      holders: [
        { subject: "a", side: "left", site: "right", start: "start" },
        { subject: "b", side: "right", site: "left", start: "start" },
      ],
      travelSeconds: 1.6,
      settleSeconds: 0.4,
    };
    const carriers: readonly [string, number][] = [
      ["a", -station],
      ["b", station],
    ];
    const refusals: IMotionCaptureCase[] = [];
    const performance: IAutoMovieMotionHumanPerformance.IView | null = FamilyCaseKit.attempt(refusals, name, (): IAutoMovieMotionHumanPerformance.IView =>
      FamilyCaseKit.perform(
        "household",
        carriers.map((
          [subject, x]: [string, number],
        ): Parameters<typeof FamilyCaseKit.perform>[1][number] =>
          ({ subject, body: who.body, at: { x, y: 0, z: 0 } }),
        ),
        {
          type: "parallel",
          parts: carriers.map(
            (
              [subject, x]: [string, number],
            ): AutoMovieMotionHumanChain["node"] =>
              AutoMovieMotionHumanChain.subject(subject).play({
                name: "carryWorkLoad",
                template: AutoMovieMotionHumanTasks.carryWorkLoad,
                params: {
                  ...params,
                  route: { target: level(x, 0, distance), pace: "slow" },
                },
              }).node,
          ),
        },
        [ends],
      ),
    );
    if (performance === null) yield* refusals;
    else
      yield {
        name,
        times: FamilyCaseKit.times(performance, 0.25, []),
        performers: ["a", "b"].map((id) => FamilyCaseKit.figure(performance, who.man, id)),
        solids: [FamilyCaseKit.solid(performance, ends, 0xb57020)],
        verdicts: [
          ...everydayVerdicts.standard(performance, "a", who.body),
          ...everydayVerdicts.standard(performance, "b", who.body),
        ],
      };
  }
}

/** Measure the blade at each beat and along each segment, including the entry blend. */
function hoeVerdicts(
  performance: IAutoMovieMotionHumanPerformance.IView,
  hoe: IAutoMovieMotionHumanProp,
  raised: IAutoMovieVector3,
): IMotionCaptureCase.IVerdict[] {
  const stroke: ReturnType<typeof performance.prop> = performance.prop(
    hoe.subject,
  );
  const blade: IAutoMovieVector3 = near(hoe, { x: 0, y: 0, z: 0 });
  // Pickup also publishes "lifted". Read only the working stroke's clock.
  const segment: ReturnType<typeof performance.segments>[number] = performance.segments("a").at(
    -1,
  )!;
  const clock: Parameters<typeof FamilyCaseKit.event>[0] = {
    segments: (): (typeof segment)[] => [segment],
  };
  const marks: readonly (readonly [number, IAutoMovieVector3])[] = [
    [segment.offset, raised],
    [FamilyCaseKit.event(clock, "bite"), { x: -0.15, y: 0, z: 1 }],
    [FamilyCaseKit.event(clock, "pullEnd"), { x: -0.15, y: 0, z: 0.8 }],
    [FamilyCaseKit.event(clock, "lifted"), { x: -0.15, y: 0.1, z: 0.78 }],
  ];
  function shown(time: number): IAutoMovieVector3 {
    return AutoMovieGeometryRigidTransform.preparePoint(stroke(time))(blade);
  }
  let miss: number = 0;
  let drift: number = 0;
  for (const [i, [time, point]] of marks.entries()) {
    miss = Math.max(miss, AutoMovieGeometryVector3.distance(shown(time), point));
    if (i === 0) continue;
    const [start, from] = marks[i - 1]!;
    const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(point, from);
    const square: number = AutoMovieGeometryVector3.dot(delta, delta);
    for (let frame: number = 1; start + frame / 24 < time; ++frame) {
      const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        shown(start + frame / 24),
        from,
      );
      const u: number = Math.max(
        0,
        Math.min(1, AutoMovieGeometryVector3.dot(offset, delta) / square),
      );
      drift =
        Math.max(drift, AutoMovieGeometryVector3.distance(offset, AutoMovieGeometryVector3.scale(delta, u)));
    }
  }
  return [
    everydayVerdicts.within(
      "blade reaches all four marks",
      miss,
      AutoMovieCoreFilmTolerance.SITE,
      "mm",
    ),
    everydayVerdicts.within(
      "blade stays on the stroke",
      drift,
      AutoMovieCoreFilmTolerance.SITE,
      "mm",
    ),
  ];
}

/** Check both displayed tips against the fixed work point and the stitch marks. */
function needleVerdicts(
  performance: IAutoMovieMotionHumanPerformance.IView,
  resting: IAutoMovieMotionHumanProp,
  working: IAutoMovieMotionHumanProp,
  crossing: IAutoMovieVector3,
): IMotionCaptureCase.IVerdict[] {
  const support: ReturnType<typeof performance.prop> = performance.prop(
    resting.subject,
  );
  const stroke: ReturnType<typeof performance.prop> = performance.prop(
    working.subject,
  );
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const left: IAutoMovieVector3 = near(resting, origin);
  const right: IAutoMovieVector3 = near(working, origin);
  const start: number = performance.segments("a").at(-1)!.offset;
  let slip: number = 0;
  const frames: number = Math.ceil((performance.end - start) * 24);
  for (let frame: number = 0; frame <= frames; ++frame) {
    const time: number = Math.min(start + frame / 24, performance.end);
    const shown: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(support(time))(
      left,
    );
    slip = Math.max(slip, AutoMovieGeometryVector3.distance(shown, crossing));
  }
  const marks: readonly (readonly [string, IAutoMovieVector3])[] = [
    ["ready", { x: 0.02, y: 0.03, z: -0.04 }],
    ["inserted", { x: 0, y: 0.005, z: -0.02 }],
    ["wrapped", { x: 0.008, y: 0.01, z: -0.018 }],
    ["drawn", { x: 0, y: 0.02, z: -0.03 }],
    ["slipped", { x: 0, y: 0.04, z: 0.01 }],
  ];
  let miss: number = 0;
  for (const [event, offset] of marks) {
    const time: number = event === "ready"
      ? start
      : FamilyCaseKit.event(performance, event);
    const goal: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(support(time))(
      AutoMovieGeometryVector3.add(left, offset),
    );
    const shown: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(stroke(time))(
      right,
    );
    miss = Math.max(miss, AutoMovieGeometryVector3.distance(shown, goal));
  }
  return [
    everydayVerdicts.within(
      "resting needle stays at the loop",
      slip,
      AutoMovieCoreFilmTolerance.SLIP,
      "mm",
    ),
    everydayVerdicts.within(
      "working needle reaches all five marks",
      miss,
      AutoMovieCoreFilmTolerance.SITE,
      "mm",
    ),
  ];
}

/*
 * One work row: its name, its props and its chain from the subject.
 */
interface IWorkRow {
  row: string;
  props: IAutoMovieMotionHumanProp[];
  chain: (chain: AutoMovieMotionHumanChain) => AutoMovieMotionHumanChain;
}

const IDENTITY: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();

/* A long prop laid level, its +Y ahead: a quarter turn about x. */
const ALONG: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
  90,
);

/* A prop site's rotation in the prop's frame. */
function siteRotation(
  prop: IAutoMovieMotionHumanProp,
  id: string,
): IAutoMovieQuaternion {
  const site = prop.affordances?.find((a) => a.id === id);
  if (site === undefined) throw new Error(`${prop.subject} has no ${id}`);
  return site.frame.rotation;
}

/* A point offset from a prop's `tip`, in the prop's frame. */
function near(
  prop: IAutoMovieMotionHumanProp,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  const tip = prop.affordances?.find((a) => a.id === "tip");
  if (tip === undefined) throw new Error(`${prop.subject} has no tip`);
  const at: IAutoMovieVector3 = tip.frame.translation;
  return { x: at.x + offset.x, y: at.y + offset.y, z: at.z + offset.z };
}

/* A level frame at an offset from the performer's sternum, in world axes. */
function aboveSternum(offset: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "site", site: "sternum" },
    transform: { position: offset, rotation: IDENTITY },
    axes: "world",
  };
}

/* A level world frame. */
function level(
  x: number,
  y: number,
  z: number,
): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: IDENTITY },
  };
}

/* A wall's frame ahead, its +Y toward the performer, its +Z up. */
function wall(
  x: number,
  y: number,
  z: number,
): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: { x, y, z },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        -90,
      ),
    },
  };
}

/*
 * A slim held prop: a capsule `length` long along its +Y and `radius` thick,
 * its `site` at its far end (or root, for `base`) and its `grip` taken from
 * above near its root, lying level ahead on the bench at `position`, or turned
 * by `rotation`.
 */
function slim(
  subject: string,
  position: IAutoMovieVector3,
  length: number,
  radius: number,
  site: "tip" | "base",
  rotation: IAutoMovieQuaternion = ALONG,
): IAutoMovieMotionHumanProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  return {
    subject,
    frame: { position, rotation },
    points: {},
    shapes: [
      {
        id: "body",
        material: "wood",
        transform: {
          position: { x: 0, y: site === "base" ? 0 : length / 2, z: 0 },
          rotation: IDENTITY,
        },
        kind: "capsule",
        radius,
        halfLength: Math.max(0, length / 2 - radius),
      },
    ],
    affordances: [
      site === "tip"
        ? toolCaseContact("tip", "socket", { x: 0, y: length, z: 0 }, y, x)
        : toolCaseContact(
            "base",
            "surface",
            { x: 0, y: 0, z: radius },
            { x: 0, y: 0, z: 1 },
            x,
          ),
      toolCaseContact(
        "grip",
        "handle",
        {
          x: 0,
          y: site === "base" ? 0 : Math.min(0.08, length / 2),
          z: -radius,
        },
        { x: 0, y: 0, z: -1 },
        y,
        { grip: "power", aperture: 2 * radius, length: Math.min(0.1, length) },
      ),
    ],
  };
}
