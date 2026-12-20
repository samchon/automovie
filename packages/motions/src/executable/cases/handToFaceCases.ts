import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanHandToFaceRows,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFace } from "../../templates/everyday/tasks/AutoMovieMotionHumanFace";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

type Task = IAutoMovieMotionHumanHandToFaceRows.Task;

export namespace handToFaceCases {
  export interface IEntry {
    params: Parameters<typeof AutoMovieMotionHumanFace.handToFace>[0];
    effector: IAutoMovieMotionHumanTouchEffector.IEffector;
    region: AutoMovieHumanoidRegion | null;
    travel: boolean;
    arrivalLabel: string;
  }
  export type IStage = Partial<Record<Task, IEntry>>;
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/handToFaceCases.ts",
  line: 38,
  column: 3,
} as const;

const TASKS: readonly Task[] = [
  "drink",
  "sip",
  "eat",
  "bite",
  "phone",
  "brushTeeth",
  "combHair",
  "washFace",
  "wipeMouth",
  "read",
];

/*
 * Capture cases of the hand-to-face tasks on the polygon man, one per task,
 * standing from quiet standing with the right hand.
 */
export function* handToFaceCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: handToFaceCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);

      for (const task of TASKS) {
        const name = `hand-face-${task}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const entry = need(stage[task], `${name} needs authored handToFace timing, contact and effector.`);
          const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [
            TouchVerdicts.effectorFrame("a", "right", entry.effector),
            ...(entry.region === null ? [] : [TouchVerdicts.regionFrame({ subject: "a", region: entry.region })]),
            ...(task === "drink" ? [{ type: "site" as const, performer: "a", path: ["gripRight"] }] : []),
            ...(task === "read"
              ? [
                  { type: "joint" as const, performer: "a", path: ["leftEye"] },
                  { type: "joint" as const, performer: "a", path: ["rightEye"] },
                ]
              : []),
          ];
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "hand-face",
              location: LOCATION,
              performers: [{ subject: "a", body: subject }],
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "handToFace",
                location: LOCATION,
                ...AutoMovieMotionHumanFace.handToFace(entry.params),
              }),
            },
            { shapes: ["a"], keypoints: ["a"], polygon: ["a"], frames },
          );
          const ready = TouchVerdicts.event(reader, "a", entry.arrivalLabel, "handToFace");
          const relax = TouchVerdicts.event(reader, "a", "relax", "handToFace");
          const window: number[] = [];
          for (let t = ready; t <= relax + 1e-9; t += 1 / 24) window.push(Math.min(t, relax));
          const verdicts: IMotionCaptureCase.IVerdict[] = [
            ...everydayVerdicts.standard({ motion, reader }, "a"),
            TouchVerdicts.clearance(motion, reader, "right forearm clears the body", reader.interval),
          ];
          if (entry.region !== null) {
            const region: TouchVerdicts.IRegion = { subject: "a", region: entry.region };
            if (!entry.travel) {
              verdicts.push(
                TouchVerdicts.within(
                  `tip on the ${entry.region} from arrival to leave`,
                  TouchVerdicts.prepareMiss(reader, "a", "right", entry.effector, region, 0),
                  window,
                  0.015,
                ),
              );
            } else {
              const offAt = TouchVerdicts.prepareOff(reader, "a", "right", entry.effector, region, 0);
              verdicts.push(
                TouchVerdicts.within(
                  `tip on the ${entry.region}'s surface over the strokes`,
                  (t: number): number => Math.abs(offAt(t)),
                  window,
                  0.01,
                ),
              );
            }
          }
          if (task === "drink") {
            const at = TouchVerdicts.event(reader, "a", "atMouth", "handToFace");
            const sample = requireValue(reader.read({ filmSecond: at }));
            const grip = sample.performers.find((actor) => actor.id === "a")?.frames.find(
              (f) => f.type === "site" && f.path[0] === "gripRight",
            );
            if (grip === undefined) throw new Error(`Missing gripRight frame at ${at} s.`);
            const cup = AutoMovieGeometryVector3.normalize(
              AutoMovieGeometryQuaternion.rotateVector(grip.world.rotation, { x: 1, y: 0, z: 0 }),
            );
            const tilt = (Math.acos(Math.min(1, Math.abs(cup.y))) * 180) / Math.PI;
            verdicts.push(everydayVerdicts.within("cup axis off vertical at atMouth", tilt, 10, "deg"));
          }
          if (task === "read") {
            const at = TouchVerdicts.event(reader, "a", "atSheet", "handToFace");
            const sample = requireValue(reader.read({ filmSecond: at }));
            const actorFrames = sample.performers.find((actor) => actor.id === "a")?.frames ?? [];
            const leftEye = actorFrames.find((f) => f.type === "joint" && f.path[0] === "leftEye")?.world.translation;
            const rightEye = actorFrames.find((f) => f.type === "joint" && f.path[0] === "rightEye")?.world.translation;
            const req = TouchVerdicts.effectorFrame("a", "right", entry.effector);
            const sheet = actorFrames.find((f) => f.type === req.type && f.path[0] === req.path[0])?.world.translation;
            if (leftEye === undefined || rightEye === undefined || sheet === undefined)
              throw new Error(`Missing eye or effector frame at ${at} s.`);
            const eyes: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
              AutoMovieGeometryVector3.add(leftEye, rightEye),
              0.5,
            );
            const distance = AutoMovieGeometryVector3.distance(sheet, eyes);
            verdicts.push({
              name: "sheet 17.5 to 58 cm from the eyes at atSheet",
              passed: distance >= 0.175 && distance <= 0.58,
              detail: `${(distance * 100).toFixed(1)} cm`,
            });
            const flexion =
              (FamilyCaseKit.angle(reader, "a", at, "neck", 0) -
                FamilyCaseKit.angle(reader, "a", reader.interval.start, "neck", 0)) +
              (FamilyCaseKit.angle(reader, "a", at, "head", 0) -
                FamilyCaseKit.angle(reader, "a", reader.interval.start, "head", 0));
            verdicts.push({
              name: "neck and head flexion 33 to 45 deg at atSheet",
              passed: flexion >= 33 && flexion <= 45,
              detail: `${flexion.toFixed(1)} deg`,
            });
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [
              [ready, entry.arrivalLabel],
              [relax, "taskEnd"],
            ]),
            verdicts,
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }
    } finally {
      compiler.close();
    }
  }
}
