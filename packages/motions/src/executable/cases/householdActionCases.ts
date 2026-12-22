import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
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
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { toolCaseContact } from "./internal/toolCaseContact";
import { requireValue } from "./requireValue";

export namespace householdActionCases {
  export interface IStage {
    sponge?: { model: IAutoMovieModelDeclaration; lift: number };
    cup?: { model: IAutoMovieModelDeclaration; lift: number };
    knife?: { body: IAutoMovieBody; lift: number };
    inhaler?: { body: IAutoMovieBody; lift: number };
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/householdActionCases.ts",
  line: 43,
  column: 3,
} as const;

/*
 * The household rows, each with the right hand from quiet standing, the prop
 * first taken up from a bench beside the right hand (`AutoMovieMotionHumanHousehold`).
 */
export function* householdActionCases(
  compiler: AutoMovieCompiler,
  subject: IAutoMovieHumanInput,
  m: IAutoMovieBodyMeasure,
  suffix: string,
  only?: (name: string) => boolean,
  stage: householdActionCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  const bench: number = m.shoulderHeight - m.upperArm - 0.15;
  const counter: number = m.shoulderHeight - m.upperArm - 0.225;
  const shelf: IAutoMovieVector3 = { x: -0.25, y: bench, z: 0.3 };
  const mouth: IAutoMovieMotionFrameTarget = { type: "site", site: "mouth" };
  function siteOfModel(model: IAutoMovieModelDeclaration, id: string): IAutoMovieVector3 {
    const reader = requireValue(compiler.model.prepare(model, { tables: ["site"], sites: [id] }));
    return requireValue(reader.read({
      type: "site",
      id,
      state: {},
      placement: AutoMovieGeometryTransform.identity(),
    })).frame.translation;
  }
  const rows: IHouseholdRow[] = [
    {
      row: "dish",
      handle: "grip",
      decisive: "scrubStart",
      prepare: () => {
        const spec = need(stage.sponge, "Dish case needs sponge model declaration and pickup lift.");
        const prop = AutoMovieMotionHumanObject.prop({
          id: "item",
          location: LOCATION,
          subject: spec.model,
          frame: { position: shelf, rotation: IDENTITY },
        });
        const dish: IAutoMovieMotionFrameTargetWorld = world({ x: -0.15, y: counter + 0.02, z: 0.35 });
        const contact: IAutoMovieRigidTransform = at(0, 0, -0.04, IDENTITY);
        return {
          prop,
          lift: spec.lift,
          check: { kind: "pose", pose: compose(dish.transform, contact) },
          chain: (c) =>
            c.play({
              id: "washDish",
              location: LOCATION,
              ...AutoMovieMotionHumanHousehold.washDish({
                sponge: "item",
                side: "right",
                dish,
                contact,
                far: at(0, 0, 0.04, IDENTITY),
                clear: at(0, 0.05, -0.04, IDENTITY),
                approachSeconds: 0.7,
                outSeconds: 0.4,
                backSeconds: 0.4,
                liftSeconds: 0.5,
              }),
            }),
        };
      },
    },
    {
      row: "chop",
      handle: "grip",
      decisive: "cut",
      prepare: () => {
        const spec = need(stage.knife, "Chop case needs knife mass declaration and pickup lift.");
        const prop = held("item", shelf, 0.28, 0.012, LAID, spec.body);
        const board: IAutoMovieMotionFrameTargetWorld = world({ x: -0.12, y: counter + 0.02, z: 0.22 });
        const cut: IAutoMovieRigidTransform = at(0, 0.012, 0.02, LAID);
        return {
          prop,
          lift: spec.lift,
          check: { kind: "pose", pose: compose(board.transform, cut) },
          chain: (c) =>
            c.play({
              id: "chopOnBoard",
              location: LOCATION,
              ...AutoMovieMotionHumanHousehold.chopOnBoard({
                knife: "item",
                side: "right",
                board,
                raised: at(0, 0.1, 0, LAID),
                cut,
                clear: at(0, 0.04, 0.02, LAID),
                raiseSeconds: 0.5,
                cutSeconds: 0.25,
                liftSeconds: 0.35,
              }),
            }),
        };
      },
    },
    {
      row: "medicine",
      handle: "body",
      decisive: "tipped",
      prepare: () => {
        const spec = need(stage.cup, "Medicine case needs cup model declaration and pickup lift.");
        const prop = AutoMovieMotionHumanObject.prop({
          id: "item",
          location: LOCATION,
          subject: spec.model,
          frame: { position: shelf, rotation: IDENTITY },
        });
        const named: IAutoMovieVector3 = siteOfModel(spec.model, "lip");
        const lip: IAutoMovieVector3 = { x: named.x, y: named.y, z: -named.z };
        return {
          prop,
          lift: spec.lift,
          check: { kind: "mouth", point: lip },
          chain: (c) =>
            c.play({
              id: "takeMedicine",
              location: LOCATION,
              ...AutoMovieMotionHumanHousehold.takeMedicine({
                cup: "item",
                side: "right",
                mouth,
                atLips: atMouth(lip, 0),
                tipped: atMouth(lip, 30),
                lowered: lowered(lip),
                raiseSeconds: 0.8,
                tipSeconds: 0.4,
                dwellSeconds: 0.5,
                lowerSeconds: 0.7,
              }),
            }),
        };
      },
    },
    {
      row: "inhaler",
      handle: "grip",
      decisive: "actuated",
      prepare: () => {
        const spec = need(stage.inhaler, "Inhaler case needs inhaler mass declaration and pickup lift.");
        const prop = held("item", shelf, 0.09, 0.015, IDENTITY, spec.body);
        const piece: IAutoMovieVector3 = { x: 0, y: 0.015, z: -0.015 - MOUTHPIECE };
        return {
          prop,
          lift: spec.lift,
          check: { kind: "mouth", point: piece },
          chain: (c) =>
            c.play({
              id: "useInhaler",
              location: LOCATION,
              ...AutoMovieMotionHumanHousehold.useInhaler({
                inhaler: "item",
                side: "right",
                mouth,
                sealed: atMouth(piece, 0),
                lowered: lowered(piece),
                press: { type: "pose", digit: "index", flexion: [20, 15, 5] },
                raiseSeconds: 0.8,
                pressSeconds: 0.25,
                releaseSeconds: 0.3,
                lowerSeconds: 0.7,
              }),
            }),
        };
      },
    },
    {
      row: "drop",
      handle: "body",
      decisive: "dropped",
      prepare: () => {
        const spec = need(stage.cup, "Drop case needs cup model declaration and pickup lift.");
        const prop = AutoMovieMotionHumanObject.prop({
          id: "item",
          location: LOCATION,
          subject: spec.model,
          frame: { position: shelf, rotation: IDENTITY },
        });
        return {
          prop,
          lift: spec.lift,
          check: undefined,
          chain: (c) =>
            c.play({
              id: "dropObject",
              location: LOCATION,
              ...AutoMovieMotionHumanHousehold.dropObject({
                prop: "item",
                side: "right",
                holdSeconds: 0.4,
                openSeconds: 0.45,
              }),
            }),
        };
      },
    },
  ];
  for (const { row, handle, decisive, prepare } of rows) {
    const name: string = `household-${row}${suffix}`;
    if (only !== undefined && !only(name)) continue;
    const refusals: IMotionCaptureCase[] = [];
    const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
      const planned = prepare();
      const { motion, reader, bodies, warnings } = FamilyCaseKit.perform(
        compiler,
        {
          name,
          seed: "household",
          location: LOCATION,
          performers: [{ subject: "a", body: subject }],
          props: [planned.prop],
          composition: planned.chain(
            AutoMovieMotionHumanChain.subject("a")
              .play({ id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) })
              .play({
                id: "pickUp",
                location: LOCATION,
                ...AutoMovieMotionHumanHandling.pickUp({
                  prop: "item",
                  handle,
                  hand: "right",
                  lift: planned.lift,
                  gripClosed: 0.15,
                }),
              }),
          ),
        },
        {
          shapes: ["a"],
          keypoints: ["a"],
          polygon: ["a"],
          frames: planned.check?.kind === "mouth"
            ? [{ type: "site", performer: "a", path: ["mouth"] }]
            : [],
        },
      );
      const path: IAutoMovieVector3[] = [];
      for (let t: number = reader.interval.start; t <= reader.interval.end + 1e-9; t += 1 / 24)
        path.push(requireValue(reader.prop("item", { filmSecond: Math.min(t, reader.interval.end) })).position);
      const time: number = FamilyCaseKit.event(reader, decisive);
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard({ motion, reader }, "a"),
      ];
      const check = planned.check;
      if (check?.kind === "pose") {
        const frame = requireValue(reader.prop("item", { filmSecond: time }));
        verdicts.push(
          everydayVerdicts.within(
            `prop at its pose at ${decisive}`,
            AutoMovieGeometryVector3.distance(frame.position, check.pose.position),
            0.01,
            "mm",
          ),
        );
      } else if (check?.kind === "mouth") {
        const frame = requireValue(reader.prop("item", { filmSecond: time }));
        const point: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
          frame.position,
          AutoMovieGeometryQuaternion.rotateVector(frame.rotation, check.point),
        );
        const sample = requireValue(reader.read({ filmSecond: time }));
        const lips = sample.performers.find((actor) => actor.id === "a")?.frames[0]?.world.translation;
        if (lips === undefined) throw new Error(`Missing retained mouth frame at ${time} s.`);
        verdicts.push(
          everydayVerdicts.within(
            `prop at the mouth at ${decisive}`,
            AutoMovieGeometryVector3.distance(point, lips),
            0.01,
            "mm",
          ),
        );
      }
      return FamilyCaseKit.figures(compiler, reader, bodies, {
        name,
        times: FamilyCaseKit.times(reader.interval, 0.25, [[time, decisive]]),
        trails: [{ color: 0x40a040, points: path }],
        boxes: [
          {
            centre: { x: -0.2, y: counter / 2, z: 0.55 },
            half: { x: 0.35, y: counter / 2, z: 0.25 },
            color: 0x9aa4b0,
          },
        ],
        verdicts,
        diagnostics: warnings,
      });
    });
    if (built !== null) yield built;
    else yield* refusals;
  }
}

interface IHouseholdRow {
  row: string;
  handle: string;
  decisive: string;
  prepare: () => {
    prop: IAutoMovieMotionPerformance.IProp;
    lift: number;
    check: IHouseholdCheck | undefined;
    chain: (chain: AutoMovieMotionHumanChainCore) => AutoMovieMotionHumanChainCore;
  };
}

type IHouseholdCheck =
  | { kind: "pose"; pose: IAutoMovieRigidTransform }
  | { kind: "mouth"; point: IAutoMovieVector3 };

const IDENTITY: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
const LAID: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
const UPRIGHT_AT_MOUTH: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);
const MOUTHPIECE: number = 0.03;
const ON_LIPS: number = 0.005;

function atMouth(point: IAutoMovieVector3, tip: number): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-tip),
    UPRIGHT_AT_MOUTH,
  );
  return {
    position: AutoMovieGeometryVector3.subtract(
      { x: 0, y: ON_LIPS, z: 0 },
      AutoMovieGeometryQuaternion.rotateVector(rotation, point),
    ),
    rotation,
  };
}

function lowered(point: IAutoMovieVector3): IAutoMovieRigidTransform {
  const pose: IAutoMovieRigidTransform = atMouth(point, 0);
  return {
    ...pose,
    position: AutoMovieGeometryVector3.add(pose.position, { x: 0, y: 0.15, z: 0.25 }),
  };
}

function at(x: number, y: number, z: number, rotation: IAutoMovieQuaternion): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation };
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation: IDENTITY } };
}

function compose(frame: IAutoMovieRigidTransform, pose: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  return {
    position: AutoMovieGeometryVector3.add(
      frame.position,
      AutoMovieGeometryQuaternion.rotateVector(frame.rotation, pose.position),
    ),
    rotation: AutoMovieGeometryQuaternion.multiply(frame.rotation, pose.rotation),
  };
}

function held(
  id: string,
  position: IAutoMovieVector3,
  length: number,
  radius: number,
  rotation: IAutoMovieQuaternion,
  body: IAutoMovieBody,
): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  return rigidCaptureProp(
    { id, location: LOCATION, frame: { position, rotation }, points: {} },
    `household-${id}`,
    body,
    [
      {
        id: "body",
        material: "wood",
        transform: { position: { x: 0, y: length / 2, z: 0 }, rotation: IDENTITY },
        kind: "capsule",
        radius,
        halfLength: Math.max(0, length / 2 - radius),
      },
    ],
    [
      toolCaseContact("base", "surface", { x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, x),
      toolCaseContact("mouthpiece", "surface", { x: 0, y: radius, z: -radius - MOUTHPIECE }, { x: 0, y: 0, z: -1 }, x),
      toolCaseContact("grip", "handle", { x: -radius, y: length / 2, z: 0 }, { x: -1, y: 0, z: 0 }, y, {
        grip: "power",
        aperture: 2 * radius,
        length: Math.min(0.1, length),
      }),
    ],
  );
}
