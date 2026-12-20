import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayGestureVerdicts } from "./everydayGestureVerdicts";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

type Kind = IAutoMovieMotionHumanGestureStroke.Kind;
type Stroke = IAutoMovieMotionHumanGesture.IStroke;

export namespace everydayGestureCases {
  export interface IEntry {
    stroke: Stroke;
    cycles: number;
  }
  export type IStage = Partial<Record<Exclude<Kind, "point" | "palmsTogether">, IEntry>> & {
    point?: { clock: Stroke["clock"]; side: AutoMovieHumanSide };
  };
}

const GOAL: IAutoMovieVector3 = { x: 1.5, y: 2.2, z: 3 };

const KINDS: readonly Kind[] = [
  "wave",
  "raiseHand",
  "cheer",
  "stopPalm",
  "point",
  "palmsUp",
  "beckon",
  "clap",
  "rubHands",
  "touchFace",
  "pushGlasses",
  "scratchHead",
  "shrug",
  "nod",
  "shakeHead",
  "bow",
  "chinLift",
  "squareShoulders",
  "slump",
];

function retainedFrames(kind: Kind): IAutoMoviePerformanceReader.IFrameRequest[] {
  const joint = (name: string): IAutoMoviePerformanceReader.IFrameRequest => ({
    type: "joint",
    performer: "a",
    path: [name],
  });
  const site = (name: string): IAutoMoviePerformanceReader.IFrameRequest => ({
    type: "site",
    performer: "a",
    path: [name],
  });
  const base: IAutoMoviePerformanceReader.IFrameRequest[] = [
    joint("leftLowerArm"),
    joint("rightLowerArm"),
  ];
  switch (kind) {
    case "point":
      return [...base, joint("rightEye"), site("indexTipRight")];
    case "touchFace":
      return [...base, site("indexTipRight"), site("forehead")];
    case "pushGlasses":
      return [...base, site("indexTipRight"), site("noseBridge")];
    case "scratchHead":
      return [...base, site("indexTipRight"), site("templeRight")];
    case "clap":
    case "rubHands":
    case "palmsUp":
      return [...base, site("palmLeft"), site("palmRight")];
    case "wave":
    case "beckon":
      return [...base, site("palmRight")];
    case "stopPalm":
      return [...base, site("palmRight"), joint("rightUpperArm")];
    case "shrug":
    case "squareShoulders":
      return [...base, joint("rightUpperArm")];
    case "slump":
      return [...base, joint("chest")];
    case "nod":
    case "shakeHead":
    case "chinLift":
      return [...base, joint("head")];
    case "raiseHand":
    case "cheer":
      return [...base, site("crown"), joint("rightHand")];
    case "bow":
    case "fistPump":
    case "palmsTogether":
    case "thumbsDown":
      return base;
  }
}

/*
 * The gesture cases of `everydayCases` (`everyday-gesture-<kind>`).
 */
export function* everydayGestureCases(
  context: () => everydayCaseKit.IContext,
  suffix: string,
  only?: (name: string) => boolean,
  stage: everydayGestureCases.IStage = {},
): Generator<IMotionCaptureCase> {
  let c: everydayCaseKit.IContext | undefined;
  const within = everydayVerdicts.within;
  const { event, angle } = everydayCaseKit;
  for (const kind of KINDS) {
    const name: string = `everyday-gesture-${kind}${suffix}`;
    if (only !== undefined && !only(name)) continue;
    c ??= context();
    let prepared: FamilyCaseKit.IPrepared;
    let cycles = 1;
    try {
      let strokeInput: Parameters<typeof AutoMovieMotionHumanEveryday.gesture>[0];
      if (kind === "point") {
        const { clock, side } = need(stage.point, "Pointing gesture needs an authored clock and side.");
        strokeInput = {
          clock,
          operations: [{
            type: "reachPoint",
            props: {
              side,
              times: { point: "strokeStart", relax: "end" },
              target: { type: "world", transform: { position: GOAL, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            },
          }],
        };
      } else {
        const entry = need(
          kind === "palmsTogether" ? undefined : stage[kind],
          `${kind} gesture needs authored stroke clock, operations and cycle count.`,
        );
        strokeInput = entry.stroke;
        cycles = entry.cycles;
      }
      prepared = everydayCaseKit.one(
        c,
        name,
        AutoMovieMotionHumanChain.subject("a").play({
          id: "gesture",
          location: c.location,
          ...AutoMovieMotionHumanEveryday.gesture(strokeInput),
        }),
        [],
        {
          shapes: ["a"],
          keypoints: ["a"],
          polygon: ["a"],
          ...(kind === "bow" ? { mass: ["a"] } : {}),
          frames: retainedFrames(kind),
        },
      );
    } catch (error: unknown) {
      yield FamilyCaseKit.refused(name, error);
      continue;
    }
    const { motion, reader, bodies, warnings } = prepared;
    const s: number = event(reader, "a", "strokeStart", "gesture");
    const e: number = event(reader, "a", "strokeEnd", "gesture");
    const r: number = event(reader, "a", "retract", "gesture");
    const end: number = reader.interval.end;
    const readPoint = (filmSecond: number, type: "joint" | "site", id: string): IAutoMovieVector3 => {
      const sample = requireValue(reader.read({ filmSecond }));
      const found = sample.performers.find((row) => row.id === "a")?.frames.find(
        (row) => row.type === type && row.path.length === 1 && row.path[0] === id,
      );
      if (found === undefined)
        throw new Error(`Missing retained ${type} frame ${id} at ${filmSecond} s.`);
      return found.world.translation;
    };
    const verdicts: IMotionCaptureCase.IVerdict[] = everydayVerdicts.standard({ motion, reader }, "a");
    const travel = everydayVerdicts.elbowTravel({ motion, reader }, "a", s, r, end);
    for (const side of ["left", "right"] as const)
      verdicts.push(
        within(`${side} elbow travel per frame outside the stroke`, travel[side], 2.5 / 24, "mm"),
      );
    if (kind === "point") {
      const mid = (s + e) / 2;
      const tip = readPoint(mid, "site", "indexTipRight");
      const eye = readPoint(mid, "joint", "rightEye");
      verdicts.push(
        within(
          "fingertip on the eye-to-target line",
          angle(
            AutoMovieGeometryVector3.subtract(tip, eye),
            AutoMovieGeometryVector3.subtract(GOAL, eye),
          ),
          2,
          "deg",
        ),
      );
    }
    if (kind === "touchFace" || kind === "pushGlasses") {
      const mid = (s + e) / 2;
      const tip = readPoint(mid, "site", "indexTipRight");
      const at = readPoint(mid, "site", kind === "touchFace" ? "forehead" : "noseBridge");
      verdicts.push(
        within(
          "fingertip at the face region",
          AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(tip, at)),
          0.015 + 0.012,
          "mm",
        ),
      );
    }
    if (kind === "bow") {
      const margin: number = everydayVerdicts.stability({ motion, reader }, "a", (s + e) / 2);
      verdicts.push({
        name: "bowed body balanced over the feet",
        passed: margin >= 0,
        detail: `${(margin * 1000).toFixed(1)} mm margin`,
      });
    }
    verdicts.push(...everydayGestureVerdicts(kind, reader, s, e, cycles));
    if (kind === "clap") {
      for (let k: number = 0; k < 4; k++) {
        const t = s + ((k + 0.5) / 4) * (e - s);
        verdicts.push(
          within(
            `palms meet on beat ${k + 1}`,
            AutoMovieGeometryVector3.length(
              AutoMovieGeometryVector3.subtract(
                readPoint(t, "site", "palmLeft"),
                readPoint(t, "site", "palmRight"),
              ),
            ),
            0.01,
            "mm",
          ),
        );
      }
    }
    yield FamilyCaseKit.figures(c.compiler, reader, bodies, {
      name,
      times: [
        { time: reader.interval.start, label: "rest" },
        { time: s / 2, label: "prepare" },
        { time: s, label: "stroke start" },
        { time: (s + e) / 2, label: "stroke" },
        { time: e, label: "stroke end" },
        { time: (r + end) / 2, label: "retract" },
        { time: end, label: "end" },
      ],
      ...(kind === "point" ? { targets: [{ at: GOAL, radius: 0.05, color: 0xd04040 }] } : {}),
      verdicts,
      diagnostics: warnings,
    });
  }
}
