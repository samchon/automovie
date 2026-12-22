import type { AutoMovieArchetypeSled } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPropActs } from "../../templates/interaction/handling/AutoMovieMotionHumanPropActs";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { requireValue } from "./requireValue";

export namespace pushPullCases {
  export interface IStage {
    set?: number;
    recover?: number;
    steps?: IAutoMovieMotionHumanWalkParams.ISteps;
    mass?: number;
    sled?: Pick<AutoMovieArchetypeSled.IParams, "pole" | "hand" | "base">;
  }
}

const SUBJECT = "a";
const SLED = "sled";
const SIDES = ["left", "right"] as const;
const IDENTITY = AutoMovieGeometryQuaternion.identity();
const DURATION = 1.5;
const TRAVEL = 1.4;
const LOCATION = {
  file: "packages/motions/src/executable/cases/pushPullCases.ts",
  line: 48,
  column: 3,
} as const;

type Row = IAutoMovieMotionHumanPushPull.Way | "press";

/** Load transport and open-palm pressure on the same two-post apparatus. */
export function* pushPullCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  only?: (name: string) => boolean,
  stage: pushPullCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const measure = requireValue(compiler.model.product(subject, { type: "measure" }));
      for (const row of ["push", "pull", "drag", "press"] as const) {
        const name = `push-pull-${row}${bodies.length === 1 ? "" : `-${id}`}`;
        if (only?.(name) === false) continue;
        try {
          yield capture(compiler, name, subject, measure, row, stage);
        } catch (error) {
          yield FamilyCaseKit.refused(name, error);
        }
      }
    } finally {
      compiler.close();
    }
  }
}

function capture(
  compiler: AutoMovieCompiler,
  name: string,
  subject: IAutoMovieHumanInput,
  measure: IAutoMovieBodyMeasure,
  row: Row,
  stage: pushPullCases.IStage,
): IMotionCaptureCase {
  const set = need(stage.set, "Push/pull cases need authored set duration in seconds.");
  const recover = need(stage.recover, "Push/pull cases need authored recover duration in seconds.");
  const mass = need(stage.mass, "Push/pull cases need authored sled mass in kilograms.");
  const sled = need(stage.sled, "Push/pull cases need authored sled pole diameter, handle length and base thickness.");
  const radius = sled.pole / 2;
  const { prop, shapes } = apparatus(measure, row, mass, sled);
  const press: boolean = row === "press";
  const params: AutoMovieMotionHumanPropActs.IPushPull = row === "press"
    ? { prop: SLED, way: "push", force: AutoMovieMotionHumanPropActs.FORCES.LIGHT, moves: false, duration: DURATION, set, recover }
    : {
        prop: SLED,
        way: row,
        force: AutoMovieMotionHumanPropActs.FORCES.LIGHT,
        to: { x: 0, y: 0, z: row === "pull" ? -TRAVEL : TRAVEL },
        steps: need(stage.steps, "Travelling push/pull/drag cases need authored walk step timing."),
        set,
        recover,
      };
  const handSite = (side: "left" | "right"): IAutoMoviePerformanceReader.IFrameRequest => ({
    type: "site",
    performer: SUBJECT,
    path: [`${press ? "palm" : "grip"}${side === "left" ? "Left" : "Right"}`],
  });
  const joint = (bone: string): IAutoMoviePerformanceReader.IFrameRequest => ({
    type: "joint",
    performer: SUBJECT,
    path: [bone],
  });
  const { motion, reader, bodies, warnings } = FamilyCaseKit.perform(
    compiler,
    {
      name,
      seed: "push-pull",
      location: LOCATION,
      performers: [{ subject: SUBJECT, body: subject }],
      props: [prop],
      composition: AutoMovieMotionHumanChain.subject(SUBJECT).play({
        id: "pushPull",
        location: LOCATION,
        ...AutoMovieMotionHumanPropActs.pushPull(params),
      }),
    },
    {
      shapes: [SUBJECT],
      keypoints: [SUBJECT],
      polygon: [SUBJECT],
      frames: [
        handSite("left"),
        handSite("right"),
        joint("leftHand"),
        joint("rightHand"),
        joint("leftUpperArm"),
        joint("rightUpperArm"),
        joint("hips"),
        joint("chest"),
        joint("upperChest"),
      ],
    },
  );
  const cue: string = press ? "press" : "roll";
  const start: number = FamilyCaseKit.event(reader, cue, SUBJECT, "pushPull");
  const release: number = FamilyCaseKit.event(reader, "release", SUBJECT, "pushPull");
  const count: number = Math.max(1, Math.ceil((release - start) * 24));
  const hold: number[] = Array.from(
    { length: count },
    (_, i): number => start + (i * (release - start)) / count,
  );
  const checks: IMotionCaptureCase.IVerdict[] = everydayVerdicts.standard({ motion, reader }, SUBJECT);
  const siteTolerance: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
  const slipTolerance: number = AutoMovieGeometryFilmToleranceOperations.FILM_SLIP;

  function readActorFrame(filmSecond: number, type: "joint" | "site", id: string): IAutoMovieVector3 {
    const sample = requireValue(reader.read({ filmSecond }));
    const found = sample.performers.find((actor) => actor.id === SUBJECT)?.frames.find(
      (f) => f.type === type && f.path.length === 1 && f.path[0] === id,
    );
    if (found === undefined) throw new Error(`Missing ${type} frame ${id} at ${filmSecond} s.`);
    return found.world.translation;
  }

  function readRoot(filmSecond: number): IAutoMovieVector3 {
    const sample = requireValue(reader.read({ filmSecond }));
    const root = sample.performers.find((actor) => actor.id === SUBJECT)?.root?.position;
    if (root === undefined) throw new Error(`Missing root position at ${filmSecond} s.`);
    return root;
  }

  for (const side of SIDES) {
    const siteName = `${press ? "palm" : "grip"}${side === "left" ? "Left" : "Right"}`;
    const points = new Map<number, IAutoMovieVector3>();
    for (const t of hold) {
      const centre = requireValue(reader.prop(SLED, { filmSecond: t }, side)).position;
      points.set(t, press ? { ...centre, z: centre.z - radius } : centre);
    }
    const point = (t: number): IAutoMovieVector3 => points.get(t)!;
    checks.push(
      TouchVerdicts.within(
        `${side} ${press ? "palm on material" : "grip on handle"}`,
        (t): number => AutoMovieGeometryVector3.distance(readActorFrame(t, "site", siteName), point(t)),
        hold,
        siteTolerance,
      ),
    );
    if (row === "drag") {
      checks.push({
        name: `${side} arm trails the shoulder and hips`,
        passed: hold.every((t): boolean => {
          const wrist = readActorFrame(t, "joint", `${side}Hand`);
          const shoulder = readActorFrame(t, "joint", `${side}UpperArm`);
          const hip = readActorFrame(t, "joint", "hips");
          return wrist.y < shoulder.y && wrist.z < shoulder.z && point(t).z < hip.z;
        }),
        detail: "wrist below and behind the shoulder, with the handle behind the hip",
      });
    }
  }

  const steady: readonly number[] = hold.slice(Math.floor(count / 4), Math.ceil((3 * count) / 4));
  const chestOffset = (filmSecond: number): IAutoMovieVector3 => {
    const sample = requireValue(reader.read({ filmSecond }));
    const frames = sample.performers.find((actor) => actor.id === SUBJECT)?.frames ?? [];
    const upper = frames.find((f) => f.type === "joint" && f.path[0] === "upperChest")
      ?? frames.find((f) => f.type === "joint" && f.path[0] === "chest");
    const hips = frames.find((f) => f.type === "joint" && f.path[0] === "hips");
    if (upper === undefined || hips === undefined) throw new Error(`Missing chest or hips at ${filmSecond} s.`);
    return AutoMovieGeometryVector3.subtract(upper.world.translation, hips.world.translation);
  };
  const neutral: number = chestOffset(reader.interval.start).z;
  const lean: number = steady.reduce((sum, t) => sum + chestOffset(t).z - neutral, 0) / steady.length;
  checks.push({
    name: "the trunk leans against the declared light resistance",
    passed: row === "pull" ? lean < 0 : lean > 0,
    detail: `${(lean * 1000).toFixed(1)} mm mean chest shift above the hips`,
  });

  if (press) {
    const entry: IAutoMovieRigidTransform = requireValue(reader.prop(SLED, { filmSecond: reader.interval.start }));
    checks.push(
      TouchVerdicts.within(
        "the pressed prop stays where it stands",
        (t): number => AutoMovieGeometryVector3.distance(
          requireValue(reader.prop(SLED, { filmSecond: t })).position,
          entry.position,
        ),
        [reader.interval.start, ...hold, release, reader.interval.end],
        AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      ),
      {
        name: "the authored stationary dwell",
        passed: Math.abs(release - start - DURATION) <= 1e-12,
        detail: `${(release - start).toFixed(6)} s (authored ${DURATION} s)`,
      },
      everydayVerdicts.within(
        "the pressed prop keeps its entry rotation",
        Math.max(...hold.map((t) =>
          (AutoMovieGeometryQuaternion.angle(
            requireValue(reader.prop(SLED, { filmSecond: t })).rotation,
            entry.rotation,
          ) * 180) / Math.PI)),
        AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
        "deg",
      ),
    );
  } else {
    const direction: number = row === "pull" ? -1 : 1;
    const atStart = readRoot(start);
    const atStop = readRoot(release);
    const sledStart = requireValue(reader.prop(SLED, { filmSecond: start })).position.z;
    checks.push(
      everydayVerdicts.within(
        "the travelling body reaches the authored destination",
        Math.abs(atStop.z - atStart.z - direction * TRAVEL),
        slipTolerance,
        "mm",
      ),
      TouchVerdicts.within(
        "the sled retains its fore-aft offset to the body",
        (t): number => Math.abs(
          requireValue(reader.prop(SLED, { filmSecond: t })).position.z -
          readRoot(t).z -
          (sledStart - atStart.z),
        ),
        hold,
        slipTolerance,
      ),
    );
  }

  return FamilyCaseKit.figures(compiler, reader, bodies, {
    name,
    times: FamilyCaseKit.times(reader.interval, 0.3, [[start, cue], [release, "release"]]),
    solids: [FamilyCaseKit.solid(reader, SLED, shapes, 0x59646e)],
    verdicts: checks,
    diagnostics: warnings,
  });
}

function apparatus(
  measure: IAutoMovieBodyMeasure,
  row: Row,
  mass: number,
  sled: Pick<AutoMovieArchetypeSled.IParams, "pole" | "hand" | "base">,
): { prop: IAutoMovieMotionPerformance.IProp; shapes: IAutoMoviePhysicalShape[] } {
  const radius: number = sled.pole / 2;
  const direction: number = row === "drag" ? -1 : 1;
  const z: number = direction * measure.forearm * (row === "drag" ? 0.57 : 1.34);
  const y: number = measure.shoulderHeight - measure.upperArm - measure.forearm / 2;
  const poles: IAutoMovieAffordance[] = SIDES.map((side) => ({
    id: side,
    kind: "handle",
    symmetry: "round",
    aperture: 2 * radius,
    length: sled.hand,
    extent: null,
    frame: AutoMovieGeometryTransform.facing(
      { x: (side === "left" ? 1 : -1) * measure.shoulderHalfWidth, y, z: 0 },
      { x: 0, y: 0, z: -direction },
      { x: 0, y: 1, z: 0 },
    ),
  }));
  const deck: number = sled.base;
  const halfPole: number = (y + sled.hand / 2 - deck) / 2;
  const shapes: IAutoMoviePhysicalShape[] = [
    {
      id: "deck",
      kind: "box",
      material: "steel",
      halfExtents: { x: measure.shoulderHalfWidth + radius, y: deck / 2, z: measure.forearm },
      transform: { position: { x: 0, y: deck / 2, z: direction * measure.forearm }, rotation: IDENTITY },
    },
    ...poles.map(({ id, frame }) => ({
      id,
      kind: "capsule" as const,
      material: "steel" as const,
      radius,
      halfLength: halfPole,
      transform: { position: { x: frame.translation.x, y: deck + halfPole, z: 0 }, rotation: IDENTITY },
    })),
  ];
  const prop = rigidCaptureProp(
    {
      id: SLED,
      location: LOCATION,
      frame: { position: { x: 0, y: 0, z }, rotation: IDENTITY },
      points: {},
      ...(row === "press" ? { fixed: true } : {}),
    },
    "push-pull-sled",
    { mass, centerOfMass: null, restitution: 0.1 },
    shapes,
    poles,
  );
  return { prop, shapes };
}
