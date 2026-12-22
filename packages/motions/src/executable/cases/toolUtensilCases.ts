import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieBody,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFace } from "../../templates/everyday/tasks/AutoMovieMotionHumanFace";
import { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { toolCaseContact } from "./internal/toolCaseContact";
import { requireValue } from "./requireValue";

export namespace toolUtensilCases {
  export interface IStage {
    scissors?: { model: IAutoMovieModelDeclaration; lift: number };
    chopsticks?: { model: IAutoMovieModelDeclaration; lift: number };
    cutlery?: { knife: IAutoMovieModelDeclaration; fork: IAutoMovieModelDeclaration; lift: number };
    spoon?: {
      model: IAutoMovieModelDeclaration;
      eat: Omit<Extract<AutoMovieMotionHumanFace.IHandToFace, { prop: string }>, "hand" | "prop">;
    };
    vesselBody?: { jar: IAutoMovieBody; lid: IAutoMovieBody; bottle: IAutoMovieBody; cap: IAutoMovieBody; lift: number };
    wrench?: { body: IAutoMovieBody; lift: number };
    drill?: { body: IAutoMovieBody; lift: number };
    broom?: { model: IAutoMovieModelDeclaration; lift: number };
    mop?: { model: IAutoMovieModelDeclaration; lift: number };
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/toolUtensilCases.ts",
  line: 48,
  column: 3,
} as const;

/*
 * The utensil rows of the tool family (`AutoMovieMotionHumanUtensilTasks`).
 */
export function toolUtensilCases(
  compiler: AutoMovieCompiler,
  subject: IAutoMovieHumanInput,
  m: IAutoMovieBodyMeasure,
  suffix: string,
  only?: (name: string) => boolean,
  stage: toolUtensilCases.IStage = {},
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  const bench: number = m.shoulderHeight - m.upperArm - 0.15;
  const right: IAutoMovieVector3 = { x: -0.25, y: bench, z: 0.3 };
  const left: IAutoMovieVector3 = { x: 0.25, y: bench, z: 0.3 };
  const ahead = (x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld => ({
    type: "world",
    transform: { position: { x, y, z }, rotation: IDENTITY },
  });
  const plate: IAutoMovieMotionFrameTargetWorld = ahead(0, bench + 0.02, 0.32);
  const closure: AutoMovieMotionHumanUtensilTasks.IClosureCourse = {
    side: "right",
    steady: "left",
    frame: ahead(0.02, bench + 0.12, 0.3),
    loosened: pose(0, 0, 0, yawed(-90)),
    lifted: pose(0, 0.04, 0, yawed(-90)),
    turnSeconds: 0.6,
    liftSeconds: 0.35,
  };
  const floor = (tool: string, leftGrip: string, rightGrip: string) => ({
    tool,
    frame: ahead(0, 0, 0.55),
    ready: pose(0, 0, 0, tilted(-35)),
    far: pose(0, 0, 0.3, tilted(-25)),
    recovered: pose(0, 0, 0, tilted(-35)),
    strokeSeconds: 0.7,
    recoverSeconds: 0.5,
    leftGrip,
    rightGrip,
  });

  const rows: readonly {
    row: string;
    build: () => {
      props: IAutoMovieMotionPerformance.IProp[];
      takes: readonly [string, string, "left" | "right", number][];
      act: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore;
    };
  }[] = [
    {
      row: "snip",
      build: () => {
        const spec = need(stage.scissors, "Snip case needs scissors model declaration and pickup lift.");
        return {
          props: [object("tool", spec.model, right)],
          takes: [["tool", "thumbRing", "right", spec.lift]],
          act: (c) =>
            c.play({
              id: "snip",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.snip({
                scissors: "tool",
                side: "right",
                thumbRing: "thumbRing",
                openSeconds: 0.3,
                dwellSeconds: 0.15,
                closeSeconds: 0.35,
              }),
            }),
        };
      },
    },
    {
      row: "chopsticks",
      build: () => {
        const spec = need(stage.chopsticks, "Chopsticks case needs chopsticks model declaration and pickup lift.");
        return {
          props: [object("tool", spec.model, right)],
          takes: [["tool", "grip", "right", spec.lift]],
          act: (c) =>
            c.play({
              id: "pinchChopsticks",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.pinchChopsticks({
                chopsticks: "tool",
                side: "right",
                indexSite: "index",
                pinchSeconds: 0.3,
                dwellSeconds: 0.3,
                openSeconds: 0.4,
              }),
            }),
        };
      },
    },
    {
      row: "cutlery",
      build: () => {
        const spec = need(stage.cutlery, "Cutlery case needs knife and fork model declarations and pickup lift.");
        return {
          props: [object("tool", spec.knife, right), object("steady", spec.fork, left)],
          takes: [
            ["steady", "grip", "left", spec.lift],
            ["tool", "grip", "right", spec.lift],
          ],
          act: (c) =>
            c.play({
              id: "cutWithKnifeAndFork",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork({
                knife: "tool",
                knifeSide: "right",
                blade: "face",
                fork: "steady",
                forkSide: "left",
                course: plate,
                path: {
                  type: "polyline",
                  points: [{ x: -0.03, y: 0, z: 0 }, { x: -0.03, y: -0.01, z: 0.04 }],
                },
                seconds: 0.8,
              }),
            }),
        };
      },
    },
    {
      row: "scoop",
      build: () => {
        const spec = need(stage.spoon, "Scoop case needs spoon model declaration and eat timing.");
        return {
          props: [object("tool", spec.model, right)],
          takes: [],
          act: (c) =>
            c
              .play({
                id: "pickUp",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.pickUp({ prop: "tool", handle: "grip", hand: "right", lift: 0 }),
              })
              .play({
                id: "scoop",
                location: LOCATION,
                ...AutoMovieMotionHumanUtensilTasks.scoop({
                  spoon: "tool",
                  side: "right",
                  frame: ahead(right.x, right.y, right.z),
                  ready: pose(0, 0, 0, IDENTITY),
                  loaded: pose(0, 0, 0.03, tilted(12)),
                  lifted: pose(0, 0.08, 0.03, tilted(12)),
                  scoopSeconds: 0.5,
                  liftSeconds: 0.4,
                }),
              })
              .play({
                id: "handToFace",
                location: LOCATION,
                ...AutoMovieMotionHumanFace.handToFace({ ...spec.eat, hand: "right", prop: "tool" }),
              }),
        };
      },
    },
    {
      row: "jar",
      build: () => {
        const spec = need(stage.vesselBody, "Jar case needs jar and lid mass declarations and pickup lift.");
        return {
          props: [vessel("steady", 0.11, 0.045, left, spec.jar), vessel("tool", 0.02, 0.05, right, spec.lid)],
          takes: [
            ["steady", "grip", "left", spec.lift],
            ["tool", "grip", "right", spec.lift],
          ],
          act: (c) =>
            c.play({
              id: "openJar",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.openJar({ ...closure, jar: "steady", lid: "tool" }),
            }),
        };
      },
    },
    {
      row: "bottle",
      build: () => {
        const spec = need(stage.vesselBody, "Bottle case needs bottle and cap mass declarations and pickup lift.");
        return {
          props: [vessel("steady", 0.22, 0.035, left, spec.bottle), vessel("tool", 0.02, 0.015, right, spec.cap)],
          takes: [
            ["steady", "grip", "left", spec.lift],
            ["tool", "grip", "right", spec.lift],
          ],
          act: (c) =>
            c.play({
              id: "openBottle",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.openBottle({ ...closure, bottle: "steady", cap: "tool" }),
            }),
        };
      },
    },
    {
      row: "wrench",
      build: () => {
        const spec = need(stage.wrench, "Wrench case needs wrench mass declaration and pickup lift.");
        return {
          props: [vessel("tool", 0.2, 0.012, right, spec.body)],
          takes: [["tool", "grip", "right", spec.lift]],
          act: (c) =>
            c.play({
              id: "wrenchTurn",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.wrenchTurn({
                wrench: "tool",
                side: "right",
                frame: ahead(-0.15, bench, 0.4),
                via: pose(0, 0, 0, yawed(20)),
                turned: pose(0, 0, 0, yawed(40)),
                firstSeconds: 0.4,
                finishSeconds: 0.35,
              }),
            }),
        };
      },
    },
    {
      row: "drill",
      build: () => {
        const spec = need(stage.drill, "Drill case needs drill mass declaration and pickup lift.");
        return {
          props: [drill("tool", right, spec.body)],
          takes: [["tool", "grip", "right", spec.lift]],
          act: (c) =>
            c.play({
              id: "drill",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.drill({
                drill: "tool",
                side: "right",
                trigger: "triggerPad",
                bit: "tip",
                work: ahead(-0.2, m.chestHeight, 0.55),
                ready: { x: 0, y: 0, z: -0.01 },
                depth: { x: 0, y: 0, z: 0.012 },
                squeezeSeconds: 0.3,
                feedSeconds: 0.6,
                withdrawSeconds: 0.4,
                releaseSeconds: 0.2,
              }),
            }),
        };
      },
    },
    {
      row: "sweep",
      build: () => {
        const spec = need(stage.broom, "Sweep case needs broom model declaration and pickup lift.");
        return {
          props: [object("tool", spec.model, { x: 0, y: 0, z: 0.4 })],
          takes: [
            ["tool", "shaft", "left", spec.lift],
            ["tool", "shaft", "right", spec.lift],
          ],
          act: (c) =>
            c.play({
              id: "sweep",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.sweep(floor("tool", "shaft", "shaft")),
            }),
        };
      },
    },
    {
      row: "mop",
      build: () => {
        const spec = need(stage.mop, "Mop case needs mop model declaration and pickup lift.");
        return {
          props: [object("tool", spec.model, { x: 0, y: 0, z: 0.4 })],
          takes: [
            ["tool", "upperGrip", "left", spec.lift],
            ["tool", "lowerGrip", "right", spec.lift],
          ],
          act: (c) =>
            c.play({
              id: "mop",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.mop(floor("tool", "upperGrip", "lowerGrip")),
            }),
        };
      },
    },
    {
      row: "vacuum",
      build: () => {
        const spec = need(stage.mop, "Vacuum case needs mop/wand model declaration and pickup lift.");
        return {
          props: [object("tool", spec.model, { x: 0, y: 0, z: 0.4 })],
          takes: [["tool", "upperGrip", "right", spec.lift]],
          act: (c) =>
            c.play({
              id: "vacuum",
              location: LOCATION,
              ...AutoMovieMotionHumanUtensilTasks.vacuum({
                ...floor("tool", "upperGrip", "upperGrip"),
                side: "right",
                grip: "upperGrip",
              }),
            }),
        };
      },
    },
  ];

  for (const { row, build } of rows) {
    const name: string = `tool-${row}${suffix}`;
    if (only?.(name) === false) continue;
    const built = FamilyCaseKit.attempt(out, name, (): IMotionCaptureCase => {
      const { props, takes, act } = build();
      let chain: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a").play({
        id: "stand",
        location: LOCATION,
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      });
      for (const [index, [prop, handle, hand, lift]] of takes.entries())
        chain = chain.play({
          id: `pickUp-${index}`,
          location: LOCATION,
          ...AutoMovieMotionHumanHandling.pickUp({ prop, handle, hand, lift, gripClosed: 0.15 }),
        });
      const { motion, reader, bodies, warnings } = FamilyCaseKit.perform(compiler, {
        name,
        seed: "tool",
        location: LOCATION,
        performers: [{ subject: "a", body: subject }],
        props,
        composition: act(chain),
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
        verdicts: everydayVerdicts.standard({ motion, reader }, "a"),
        diagnostics: warnings,
      });
    });
    if (built !== null) out.push(built);
  }
  return out;
}

const IDENTITY: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();

function yawed(degrees: number): IAutoMovieQuaternion {
  return AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees);
}

function tilted(degrees: number): IAutoMovieQuaternion {
  return AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees);
}

function pose(x: number, y: number, z: number, rotation: IAutoMovieQuaternion): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation };
}

function object(
  id: string,
  model: IAutoMovieModelDeclaration,
  at: IAutoMovieVector3,
): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id,
    location: LOCATION,
    subject: model,
    frame: { position: at, rotation: IDENTITY },
  });
}

function vessel(
  id: string,
  height: number,
  radius: number,
  at: IAutoMovieVector3,
  body: IAutoMovieBody,
): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  return rigidCaptureProp(
    { id, location: LOCATION, frame: { position: at, rotation: IDENTITY }, points: {} },
    `utensil-${id}`,
    body,
    [
      {
        id: "body",
        material: "wood",
        transform: pose(0, height / 2, 0, IDENTITY),
        kind: "capsule",
        radius,
        halfLength: Math.max(0, height / 2 - radius),
      },
    ],
    [
      toolCaseContact("base", "surface", { x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, x),
      toolCaseContact("top", "surface", { x: 0, y: height, z: 0 }, y, x),
      toolCaseContact("grip", "handle", { x: -radius, y: height / 2, z: 0 }, { x: -1, y: 0, z: 0 }, y, {
        grip: "power",
        aperture: 2 * radius,
        length: Math.min(0.1, height),
      }),
    ],
  );
}

function drill(
  id: string,
  at: IAutoMovieVector3,
  body: IAutoMovieBody,
): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  return rigidCaptureProp(
    {
      id,
      location: LOCATION,
      frame: { position: at, rotation: IDENTITY },
      points: { tip: { point: { x: 0, y: 0.13, z: 0.2 }, normal: z } },
    },
    "utensil-drill",
    body,
    [
      {
        id: "grip",
        material: "wood",
        transform: pose(0, 0.06, 0, IDENTITY),
        kind: "capsule",
        radius: 0.02,
        halfLength: 0.04,
      },
      {
        id: "body",
        material: "wood",
        transform: pose(0, 0.13, 0.06, AutoMovieGeometryQuaternion.prepareAxisAngle(x)(90)),
        kind: "capsule",
        radius: 0.03,
        halfLength: 0.08,
      },
    ],
    [
      toolCaseContact("grip", "handle", { x: 0, y: 0.06, z: -0.02 }, { x: 0, y: 0, z: -1 }, y, {
        grip: "power",
        aperture: 0.04,
        length: 0.1,
      }),
      toolCaseContact("tip", "socket", { x: 0, y: 0.13, z: 0.2 }, z, x),
      toolCaseContact("triggerSlider", "slider", { x: 0, y: 0.1, z: 0.02 }, z, y, { travel: 0.002 }),
      toolCaseContact("triggerPad", "button", { x: 0, y: 0.1, z: 0.025 }, z, y, { rides: "triggerSlider" }),
    ],
  );
}
