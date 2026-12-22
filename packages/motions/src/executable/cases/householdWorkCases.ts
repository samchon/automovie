import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieBody,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPace } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanStandingTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanFloor } from "../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { toolCaseContact } from "./internal/toolCaseContact";
import { requireValue } from "./requireValue";

export namespace householdWorkCases {
  export interface IStage {
    paintbrush?: {
      model: IAutoMovieModelDeclaration;
      lift: number;
      bring: Pick<Parameters<typeof AutoMovieMotionHumanHandling.bring>[0], "width" | "hold">;
    };
    needle?: {
      model: IAutoMovieModelDeclaration;
      lift: number;
      bring: Pick<Parameters<typeof AutoMovieMotionHumanHandling.bring>[0], "width" | "hold">;
    };
    hoe?: {
      body: IAutoMovieBody;
      lift: number;
      bring: Pick<Parameters<typeof AutoMovieMotionHumanHandling.bring>[0], "width" | "hold">;
    };
    bandage?: { body: IAutoMovieBody; lift: number };
    sew?: { body: IAutoMovieBody; lift: number };
    plank?: { body: IAutoMovieBody };
    lieDown?: AutoMovieMotionHumanFloor.IStandingTransfer & AutoMovieMotionHumanFloor.IHip;
    kneelSit?: Omit<AutoMovieMotionHumanStandingTransitions.IKneel, "kind">;
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/householdWorkCases.ts",
  line: 54,
  column: 3,
} as const;

/*
 * The work and care rows of the household family (`AutoMovieMotionHumanTasks`).
 */
export function* householdWorkCases(
  compiler: AutoMovieCompiler,
  subject: IAutoMovieHumanInput,
  m: IAutoMovieBodyMeasure,
  suffix: string,
  only?: (name: string) => boolean,
  stage: householdWorkCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  const bench: number = m.shoulderHeight - m.upperArm - 0.15;
  const right: IAutoMovieVector3 = { x: -0.25, y: bench, z: 0.3 };
  const left: IAutoMovieVector3 = { x: 0.25, y: bench, z: 0.3 };
  const stand = (c: AutoMovieMotionHumanChainCore): AutoMovieMotionHumanChainCore =>
    c.play({ id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) });
  const take = (
    c: AutoMovieMotionHumanChainCore,
    prop: string,
    handle: string,
    hand: "left" | "right",
    lift: number,
  ) =>
    c.play({
      id: `pickUp-${prop}`,
      location: LOCATION,
      ...AutoMovieMotionHumanHandling.pickUp({ prop, handle, hand, lift, gripClosed: 0.15 }),
    });
  const crossing: IAutoMovieVector3 = { x: 0, y: m.shoulderHeight - m.upperArm, z: 0.5 };
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const leftTurn: IAutoMovieQuaternion = turn(-45);
  const ready: IAutoMovieVector3 = { x: 0.02, y: 0.03, z: -0.04 };
  const opened: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    crossing,
    AutoMovieGeometryQuaternion.rotateVector(leftTurn, ready),
  );
  const tilt = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const raised: IAutoMovieVector3 = { x: -0.15, y: 0.15, z: 1 };

  function tipSite(model: IAutoMovieModelDeclaration) {
    const reader = requireValue(compiler.model.prepare(model, { tables: ["site"], sites: ["tip"] }));
    return requireValue(reader.read({
      type: "site",
      id: "tip",
      state: {},
      placement: AutoMovieGeometryTransform.identity(),
    })).frame;
  }

  function lie(c: AutoMovieMotionHumanChainCore): AutoMovieMotionHumanChainCore {
    const timing = need(stage.lieDown, "Supine work cases need authored floor transfer timings.");
    return c.play({
      id: "lieDown",
      location: LOCATION,
      ...AutoMovieMotionHumanFloor.lieDown({ ...timing, kind: "supine", from: "standing" }),
    });
  }

  const rows: readonly {
    row: string;
    build: () => {
      props: IAutoMovieMotionPerformance.IProp[];
      chain: (c: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore;
      extraVerdicts?: (reader: IAutoMoviePerformanceReader) => IMotionCaptureCase.IVerdict[];
    };
  }[] = [
    {
      row: "paint",
      build: () => {
        const spec = need(stage.paintbrush, "Paint case needs paintbrush model declaration and pickup lift.");
        return {
          props: [
            AutoMovieMotionHumanObject.prop({
              id: "tool",
              location: LOCATION,
              subject: spec.model,
              frame: { position: right, rotation: IDENTITY },
            }),
          ],
          chain: (c) =>
            take(stand(c), "tool", "grip", "right", spec.lift).play({
              id: "paintStroke",
              location: LOCATION,
              ...AutoMovieMotionHumanTasks.paintStroke({
                brush: "tool",
                tip: "tip",
                surface: wall(-0.15, m.chestHeight, 0.55),
                path: { type: "polyline", points: [{ x: 0.05, y: 0, z: 0 }, { x: -0.1, y: 0, z: 0.02 }] },
                seconds: 0.9,
              }),
            }),
        };
      },
    },
    {
      row: "hoe",
      build: () => {
        const spec = need(stage.hoe, "Hoe case needs hoe mass declaration and pickup lift.");
        const bladeLocal: IAutoMovieVector3 = { x: 0, y: 1.1, z: 0 };
        const tipRot = toolCaseContact("tip", "socket", bladeLocal, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }).frame.rotation;
        const hoe = slim("tool", right, 1.1, 0.016, "tip", spec.body, tilt(140));
        return {
          props: [hoe],
          chain: (c) =>
            stand(c)
              .play({
                id: "pickUp",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.pickUp({
                  prop: "tool",
                  handle: "grip",
                  hand: "right",
                  lift: spec.lift,
                  gripClosed: 0.15,
                  use: { tip: "tip", line: "forearm" },
                }),
              })
              .play({
                id: "walk",
                location: LOCATION,
                ...AutoMovieMotionHumanGait.walk({
                  to: { x: m.shoulderHalfWidth, y: 0, z: right.z },
                  facing: { type: "yaw", yaw: 0 },
                }),
              })
              .play({
                id: "bring",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.bring({
                  ...spec.bring,
                  hands: {
                    right: {
                      prop: "tool",
                      site: "tip",
                      target: {
                        type: "world",
                        transform: {
                          position: raised,
                          rotation: AutoMovieGeometryQuaternion.multiply(
                            AutoMovieGeometryQuaternion.multiply(tilt(150), turn(90)),
                            tipRot,
                          ),
                        },
                      },
                    },
                  },
                }),
              })
              .play({
                id: "hoeBed",
                location: LOCATION,
                ...AutoMovieMotionHumanTasks.hoeBed({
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
                }),
              }),
          extraVerdicts: (reader) => hoeVerdicts(reader, bladeLocal, raised),
        };
      },
    },
    {
      row: "bandage",
      build: () => {
        const spec = need(stage.bandage, "Bandage case needs roll mass declaration and pickup lift.");
        return {
          props: [slim("tool", right, 0.08, 0.018, "tip", spec.body)],
          chain: (c) =>
            take(stand(c), "tool", "grip", "right", spec.lift).play({
              id: "wrapBandage",
              location: LOCATION,
              ...AutoMovieMotionHumanTasks.wrapBandage({
                roll: "tool",
                site: "tip",
                limb: level(-0.05, m.waistHeight + 0.05, 0.4),
                path: {
                  type: "polyline",
                  points: [{ x: 0.05, y: 0, z: -0.04 }, { x: -0.03, y: 0, z: -0.04 }, { x: -0.05, y: 0, z: 0.02 }],
                },
                seconds: 1.2,
              }),
            }),
        };
      },
    },
    {
      row: "sew",
      build: () => {
        const spec = need(stage.sew, "Sew case needs needle mass declaration and pickup lift.");
        return {
          props: [slim("tool", right, 0.12, 0.008, "tip", spec.body)],
          chain: (c) =>
            take(stand(c), "tool", "grip", "right", spec.lift).play({
              id: "sewStitch",
              location: LOCATION,
              ...AutoMovieMotionHumanTasks.sewStitch({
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
              }),
            }),
        };
      },
    },
    {
      row: "knit",
      build: () => {
        const spec = need(stage.needle, "Knit case needs knitting needle model declaration and pickup lift.");
        const tipFrame = tipSite(spec.model);
        const resting = AutoMovieMotionHumanObject.prop({
          id: "resting",
          location: LOCATION,
          subject: spec.model,
          frame: { position: left, rotation: IDENTITY },
        });
        const working = AutoMovieMotionHumanObject.prop({
          id: "tool",
          location: LOCATION,
          subject: spec.model,
          frame: { position: right, rotation: IDENTITY },
        });
        const nearTip = (offset: IAutoMovieVector3): IAutoMovieVector3 => ({
          x: tipFrame.translation.x + offset.x,
          y: tipFrame.translation.y + offset.y,
          z: tipFrame.translation.z + offset.z,
        });
        return {
          props: [resting, working],
          chain: (c) =>
            stand(c)
              .play({
                id: "pickUpLeft",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.pickUp({
                  prop: "resting",
                  handle: "grip",
                  hand: "left",
                  lift: spec.lift,
                  gripClosed: 0.15,
                  use: { tip: "tip", line: "forearm" },
                }),
              })
              .play({
                id: "pickUpRight",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.pickUp({
                  prop: "tool",
                  handle: "grip",
                  hand: "right",
                  lift: spec.lift,
                  gripClosed: 0.15,
                  use: { tip: "tip", line: "forearm" },
                }),
              })
              .play({
                id: "bring",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.bring({
                  ...spec.bring,
                  hands: {
                    left: {
                      prop: "resting",
                      site: "tip",
                      target: {
                        type: "world",
                        transform: {
                          position: crossing,
                          rotation: AutoMovieGeometryQuaternion.multiply(leftTurn, tipFrame.rotation),
                        },
                      },
                    },
                    right: {
                      prop: "tool",
                      site: "tip",
                      target: {
                        type: "world",
                        transform: {
                          position: opened,
                          rotation: AutoMovieGeometryQuaternion.multiply(turn(45), tipFrame.rotation),
                        },
                      },
                    },
                  },
                }),
              })
              .play({
                id: "knitStitch",
                location: LOCATION,
                ...AutoMovieMotionHumanTasks.knitStitch({
                  needle: "tool",
                  tip: "tip",
                  restingNeedle: { type: "held", prop: "resting" },
                  ready: nearTip(ready),
                  inserted: nearTip({ x: 0, y: 0.005, z: -0.02 }),
                  wrapped: nearTip({ x: 0.008, y: 0.01, z: -0.018 }),
                  drawn: nearTip({ x: 0, y: 0.02, z: -0.03 }),
                  slipped: nearTip({ x: 0, y: 0.04, z: 0.01 }),
                  insertSeconds: 0.3,
                  wrapSeconds: 0.3,
                  drawSeconds: 0.3,
                  slipSeconds: 0.3,
                  side: "right",
                  digits: [{ time: "wrapped", digits: [{ type: "pose", digit: "index", flexion: [10, 5, 2] }], event: "yarnGuided" }],
                }),
              }),
          extraVerdicts: (reader) => needleVerdicts(reader, tipFrame.translation, crossing),
        };
      },
    },
    {
      row: "under-car",
      build: () => ({
        props: [],
        chain: (c) =>
          lie(c).play({
            id: "workUnderCar",
            location: LOCATION,
            ...AutoMovieMotionHumanTasks.workUnderCar({
              side: "right",
              target: aboveSternum({ x: -m.shoulderHalfWidth, y: 1.5 * m.forearm, z: 0 }),
              approachSeconds: 0.8,
              holdSeconds: 0.6,
              withdrawSeconds: 0.8,
            }),
          }),
      }),
    },
    {
      row: "cpr",
      build: () => {
        const kneel = need(stage.kneelSit, "CPR case needs authored kneelSit timings and posture.");
        return {
          props: [],
          chain: (c) =>
            stand(c)
              .play({
                id: "kneelSit",
                location: LOCATION,
                ...AutoMovieMotionHumanStandingTransitions.kneelSit(kneel),
              })
              .play({
                id: "cprReach",
                location: LOCATION,
                ...AutoMovieMotionHumanTasks.cprReach({
                  leftPalm: aboveSternum({ x: 0.02, y: -0.35, z: 0.4 }),
                  rightPalm: aboveSternum({ x: -0.02, y: -0.34, z: 0.4 }),
                  reachSeconds: 0.7,
                  holdSeconds: 0.5,
                }),
              }),
        };
      },
    },
    {
      row: "chest",
      build: () => {
        throw new Error(
          "Unsupported capture staging: procedural prop motion callbacks are not part of IAutoMovieMotionPerformance.IProp.",
        );
      },
    },
  ];

  for (const { row, build } of rows) {
    const name: string = `household-${row}${suffix}`;
    if (only !== undefined && !only(name)) continue;
    const refusals: IMotionCaptureCase[] = [];
    const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
      const { props, chain, extraVerdicts } = build();
      const { motion, reader, bodies, warnings } = FamilyCaseKit.perform(compiler, {
        name,
        seed: "household",
        location: LOCATION,
        performers: [{ subject: "a", body: subject }],
        props,
        composition: chain(AutoMovieMotionHumanChain.subject("a")),
      });
      const trails = props.map((p) => {
        const points: IAutoMovieVector3[] = [];
        for (let t: number = reader.interval.start; t <= reader.interval.end + 1e-9; t += 1 / 24)
          points.push(requireValue(reader.prop(p.id, { filmSecond: Math.min(t, reader.interval.end) })).position);
        return { color: 0x40a040, points };
      });
      return FamilyCaseKit.figures(compiler, reader, bodies, {
        name,
        times: FamilyCaseKit.times(reader.interval, 0.25, []),
        trails,
        verdicts: [
          ...everydayVerdicts.standard({ motion, reader }, "a"),
          ...(extraVerdicts ? extraVerdicts(reader) : []),
        ],
        diagnostics: warnings,
      });
    });
    if (built !== null) yield built;
    else yield* refusals;
  }

  // Two people carry a plank by its ends.
  {
    const name: string = `household-plank${suffix}`;
    if (only !== undefined && !only(name)) return;
    const refusals: IMotionCaptureCase[] = [];
    const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
      const spec = need(stage.plank, "Plank case needs plank mass declaration.");
      const distance: number = 0.6;
      const half: number = 0.5;
      const radius: number = 0.03;
      const grip: number = half - 0.05;
      const station: number = grip + m.shoulderHalfWidth;
      const departure: IAutoMovieRigidTransform = {
        position: { x: 0, y: (m.waistHeight + m.shoulderHeight) / 2, z: 0.36 },
        rotation: IDENTITY,
      };
      const ends = rigidCaptureProp(
        { id: "plank", location: LOCATION, frame: departure, points: {} },
        "work-plank",
        spec.body,
        [
          {
            id: "body",
            material: "wood",
            kind: "capsule",
            radius,
            halfLength: half - radius,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
            },
          },
        ],
        [
          toolCaseContact("left", "bar", { x: grip, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: -1, y: 0, z: 0 }, {
            aperture: 2 * radius,
            symmetry: "round",
          }),
          toolCaseContact("right", "bar", { x: -grip, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, {
            aperture: 2 * radius,
            symmetry: "round",
          }),
        ],
      );
      const baseParams = {
        load: ends.id,
        frame: level(0, 0, 0),
        departure,
        arrival: { ...departure, position: { ...departure.position, z: departure.position.z + distance } },
        holders: [
          { subject: "a", side: "left" as const, site: "right", start: "start" as const },
          { subject: "b", side: "right" as const, site: "left", start: "start" as const },
        ],
        settleSeconds: 0.4,
      };
      const carriers: readonly [string, number][] = [["a", -station], ["b", station]];
      const { motion, reader, bodies, warnings } = FamilyCaseKit.perform(compiler, {
        name,
        seed: "household",
        location: LOCATION,
        props: [ends],
        performers: carriers.map(([id, x]) => ({ subject: id, body: subject, at: { x, y: 0, z: 0 } })),
        composition: carriers.map(([id, x]) =>
          AutoMovieMotionHumanChain.subject(id).play({
            id: "carryWorkLoad",
            location: LOCATION,
            ...AutoMovieMotionHumanTasks.carryWorkLoad({
              ...baseParams,
              route: { target: level(x, 0, distance), pace: AutoMovieMotionHumanPace.SLOW },
            }),
          }),
        ),
      });
      return FamilyCaseKit.figures(compiler, reader, bodies, {
        name,
        times: FamilyCaseKit.times(reader.interval, 0.25, []),
        verdicts: [
          ...everydayVerdicts.standard({ motion, reader }, "a"),
          ...everydayVerdicts.standard({ motion, reader }, "b"),
        ],
        diagnostics: warnings,
      });
    });
    if (built !== null) yield built;
    else yield* refusals;
  }
}

function hoeVerdicts(
  reader: IAutoMoviePerformanceReader,
  blade: IAutoMovieVector3,
  raised: IAutoMovieVector3,
): IMotionCaptureCase.IVerdict[] {
  const action = reader.actions.find((row) => row.performer === "a" && row.action === "hoeBed");
  if (action === undefined) throw new Error("Missing hoeBed action.");
  const marks: readonly (readonly [number, IAutoMovieVector3])[] = [
    [action.interval.start, raised],
    [FamilyCaseKit.event(reader, "bite", "a", "hoeBed"), { x: -0.15, y: 0, z: 1 }],
    [FamilyCaseKit.event(reader, "pullEnd", "a", "hoeBed"), { x: -0.15, y: 0, z: 0.8 }],
    [FamilyCaseKit.event(reader, "lifted", "a", "hoeBed"), { x: -0.15, y: 0.1, z: 0.78 }],
  ];
  function shown(time: number): IAutoMovieVector3 {
    return AutoMovieGeometryRigidTransform.preparePoint(
      requireValue(reader.prop("tool", { filmSecond: time })),
    )(blade);
  }
  let miss = 0;
  let drift = 0;
  for (const [i, [time, point]] of marks.entries()) {
    miss = Math.max(miss, AutoMovieGeometryVector3.distance(shown(time), point));
    if (i === 0) continue;
    const [start, from] = marks[i - 1]!;
    const delta = AutoMovieGeometryVector3.subtract(point, from);
    const square = AutoMovieGeometryVector3.dot(delta, delta);
    for (let frame = 1; start + frame / 24 < time; ++frame) {
      const offset = AutoMovieGeometryVector3.subtract(shown(start + frame / 24), from);
      const u = Math.max(0, Math.min(1, AutoMovieGeometryVector3.dot(offset, delta) / square));
      drift = Math.max(drift, AutoMovieGeometryVector3.distance(offset, AutoMovieGeometryVector3.scale(delta, u)));
    }
  }
  return [
    everydayVerdicts.within("blade reaches all four marks", miss, AutoMovieGeometryFilmToleranceOperations.FILM_SITE, "mm"),
    everydayVerdicts.within("blade stays on the stroke", drift, AutoMovieGeometryFilmToleranceOperations.FILM_SITE, "mm"),
  ];
}

function needleVerdicts(
  reader: IAutoMoviePerformanceReader,
  tip: IAutoMovieVector3,
  crossing: IAutoMovieVector3,
): IMotionCaptureCase.IVerdict[] {
  const action = reader.actions.find((row) => row.performer === "a" && row.action === "knitStitch");
  if (action === undefined) throw new Error("Missing knitStitch action.");
  const start = action.interval.start;
  let slip = 0;
  const frames = Math.ceil((reader.interval.end - start) * 24);
  for (let frame = 0; frame <= frames; ++frame) {
    const time = Math.min(start + frame / 24, reader.interval.end);
    const shown = AutoMovieGeometryRigidTransform.preparePoint(
      requireValue(reader.prop("resting", { filmSecond: time })),
    )(tip);
    slip = Math.max(slip, AutoMovieGeometryVector3.distance(shown, crossing));
  }
  const marks: readonly (readonly [string, IAutoMovieVector3])[] = [
    ["ready", { x: 0.02, y: 0.03, z: -0.04 }],
    ["inserted", { x: 0, y: 0.005, z: -0.02 }],
    ["wrapped", { x: 0.008, y: 0.01, z: -0.018 }],
    ["drawn", { x: 0, y: 0.02, z: -0.03 }],
    ["slipped", { x: 0, y: 0.04, z: 0.01 }],
  ];
  let miss = 0;
  for (const [event, offset] of marks) {
    const time = event === "ready" ? start : FamilyCaseKit.event(reader, event, "a", "knitStitch");
    const goal = AutoMovieGeometryRigidTransform.preparePoint(
      requireValue(reader.prop("resting", { filmSecond: time })),
    )(AutoMovieGeometryVector3.add(tip, offset));
    const shown = AutoMovieGeometryRigidTransform.preparePoint(
      requireValue(reader.prop("tool", { filmSecond: time })),
    )(tip);
    miss = Math.max(miss, AutoMovieGeometryVector3.distance(shown, goal));
  }
  return [
    everydayVerdicts.within("resting needle stays at the loop", slip, AutoMovieGeometryFilmToleranceOperations.FILM_SLIP, "mm"),
    everydayVerdicts.within("working needle reaches all five marks", miss, AutoMovieGeometryFilmToleranceOperations.FILM_SITE, "mm"),
  ];
}

const IDENTITY: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
const ALONG: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);

function aboveSternum(offset: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "site", site: "sternum" },
    transform: { position: offset, rotation: IDENTITY },
    axes: "world",
  };
}

function level(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

function wall(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: { x, y, z },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
    },
  };
}

function slim(
  id: string,
  position: IAutoMovieVector3,
  length: number,
  radius: number,
  site: "tip" | "base",
  body: IAutoMovieBody,
  rotation: IAutoMovieQuaternion = ALONG,
): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  return rigidCaptureProp(
    { id, location: LOCATION, frame: { position, rotation }, points: {} },
    `work-${id}`,
    body,
    [
      {
        id: "body",
        material: "wood",
        transform: { position: { x: 0, y: site === "base" ? 0 : length / 2, z: 0 }, rotation: IDENTITY },
        kind: "capsule",
        radius,
        halfLength: Math.max(0, length / 2 - radius),
      },
    ],
    [
      site === "tip"
        ? toolCaseContact("tip", "socket", { x: 0, y: length, z: 0 }, y, x)
        : toolCaseContact("base", "surface", { x: 0, y: 0, z: radius }, { x: 0, y: 0, z: 1 }, x),
      toolCaseContact("grip", "handle", { x: 0, y: site === "base" ? 0 : Math.min(0.08, length / 2), z: -radius }, { x: 0, y: 0, z: -1 }, y, {
        grip: "power",
        aperture: 2 * radius,
        length: Math.min(0.1, length),
      }),
    ],
  );
}
