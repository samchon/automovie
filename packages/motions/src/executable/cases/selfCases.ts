import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { AutoMovieMotionHumanTouch } from "../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

type SelfTouchRow =
  | "pat-belly"
  | "rub-nape"
  | "scratch-forearm"
  | "hug-self"
  | "cover-ears"
  | "hand-on-heart"
  | "slap-thigh"
  | "facepalm"
  | "wipe-brow";

type RollKind = "neckRoll" | "shoulderRoll";
type RaiseKind = "stretch" | "victory" | "fistPump";

export namespace selfCases {
  export interface ITouchEntry {
    touch: AutoMovieMotionHumanTouch.ITouch;
    hands: readonly [AutoMovieHumanSide, AutoMovieHumanoidRegion][];
    effector: IAutoMovieMotionHumanTouchEffector.IEffector;
    lift: boolean;
    travel: boolean;
    count?: number;
  }
  export interface IStage {
    touch?: Partial<Record<SelfTouchRow, ITouchEntry>>;
    roll?: Partial<Record<RollKind, AutoMovieMotionHumanExpression.ISelfAction>>;
    raise?: Partial<Record<RaiseKind, AutoMovieMotionHumanExpression.ISelfAction>>;
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/selfCases.ts",
  line: 53,
  column: 3,
} as const;

const TOUCH_ROWS: readonly SelfTouchRow[] = [
  "pat-belly",
  "rub-nape",
  "scratch-forearm",
  "hug-self",
  "cover-ears",
  "hand-on-heart",
  "slap-thigh",
  "facepalm",
  "wipe-brow",
];

const ROLL_BONES: Record<RollKind, readonly AutoMovieHumanoidBone[]> = {
  neckRoll: ["neck", "head"],
  shoulderRoll: ["leftShoulder", "rightShoulder"],
};

/*
 * Capture cases of the self-directed body actions on one polygon man standing
 * from quiet standing.
 */
export function* selfCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: selfCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const measure = requireValue(compiler.model.product(subject, { type: "measure" }));

      for (const label of TOUCH_ROWS) {
        const name: string = `self-${label}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const entry = need(stage.touch?.[label], `${name} needs authored touch timing, hands and effector.`);
          const frames: IAutoMoviePerformanceReader.IFrameRequest[] = entry.hands.flatMap(([side, region]) => [
            TouchVerdicts.effectorFrame("a", side, entry.effector),
            TouchVerdicts.regionFrame({ subject: "a", region }),
          ]);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "self",
              location: LOCATION,
              performers: [{ subject: "a", body: subject }],
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "touch",
                location: LOCATION,
                ...AutoMovieMotionHumanTouch.touch(entry.touch),
              }),
            },
            { shapes: ["a"], keypoints: ["a"], polygon: ["a"], frames },
          );
          const ready = TouchVerdicts.event(reader, "a", "ready", "touch");
          const relax = TouchVerdicts.event(reader, "a", "relax", "touch");
          const verdicts: IMotionCaptureCase.IVerdict[] = [
            ...everydayVerdicts.standard({ motion, reader }, "a"),
          ];
          for (const [side, region] of entry.hands) {
            const at: TouchVerdicts.IRegion = { subject: "a", region };
            const offAt = TouchVerdicts.prepareOff(reader, "a", side, entry.effector, at, 0);
            const off = (t: number): number => Math.abs(offAt(t));
            if (entry.lift) {
              verdicts.push(
                TouchVerdicts.within(`${side} effector on the ${region} at arrival and leave`, off, [ready, relax], 0.01),
              );
              const count = entry.count ?? 3;
              const n = TouchVerdicts.touches(off, ready, relax, 0.01);
              verdicts.push({ name: `${side} hand comes down ${count} times`, passed: n === count, detail: `${n} touches within 10 mm` });
            } else {
              const window: number[] = [];
              for (let t = ready; t <= relax + 1e-9; t += 1 / 24) window.push(Math.min(t, relax));
              verdicts.push(
                TouchVerdicts.within(
                  `${side} effector on the ${region} through the contact`,
                  entry.travel ? off : TouchVerdicts.prepareMiss(reader, "a", side, entry.effector, at, 0),
                  window,
                  0.01,
                ),
              );
            }
          }
          verdicts.push(TouchVerdicts.clearance(motion, reader, "self-touch forearm clearance", reader.interval));
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [[ready, "ready"], [relax, "relax"]]),
            verdicts,
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }

      for (const kind of ["neckRoll", "shoulderRoll"] as const) {
        const name: string = `self-${kind}${suffix}`;
        const count = 2;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const actionParams = need(stage.roll?.[kind], `${name} needs authored selfAction orbit staging.`);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(compiler, {
            name,
            seed: "self",
            location: LOCATION,
            performers: [{ subject: "a", body: subject }],
            composition: AutoMovieMotionHumanChain.subject("a").play({
              id: "selfAction",
              location: LOCATION,
              ...AutoMovieMotionHumanExpression.selfAction(actionParams),
            }),
          });
          const strokeStart = TouchVerdicts.event(reader, "a", "strokeStart", "selfAction");
          const strokeEnd = TouchVerdicts.event(reader, "a", "strokeEnd", "selfAction");
          const peaks = reader.actions
            .filter((row) => row.performer === "a")
            .flatMap((row) => row.events)
            .filter((e) => /^rollPeak\d+$/.test(e.name)).length;
          const returned = Math.max(
            ...ROLL_BONES[kind].flatMap((bone) =>
              ([0, 1] as const).map((axis) =>
                Math.abs(
                  FamilyCaseKit.angle(reader, "a", strokeEnd, bone, axis) -
                    FamilyCaseKit.angle(reader, "a", strokeStart, bone, axis),
                ),
              ),
            ),
          );
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [[strokeStart, "strokeStart"], [strokeEnd, "strokeEnd"]]),
            verdicts: [
              ...everydayVerdicts.standard({ motion, reader }, "a"),
              { name: `rolls ${count} orbits`, passed: peaks === count, detail: `${peaks} rollPeak events` },
              { name: "orbiting joints return to the entry posture within 1 degree", passed: returned <= 1, detail: `${returned.toFixed(2)} deg` },
            ],
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }

      for (const kind of ["stretch", "victory", "fistPump"] as const) {
        const name: string = `self-${kind}${suffix}`;
        const count = kind === "fistPump" ? 3 : 1;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const actionParams = need(stage.raise?.[kind], `${name} needs authored selfAction raise/pump staging.`);
          const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [
            { type: "site", performer: "a", path: ["crown"] },
            { type: "joint", performer: "a", path: ["leftHand"] },
            { type: "joint", performer: "a", path: ["rightHand"] },
            { type: "joint", performer: "a", path: ["leftUpperArm"] },
            { type: "joint", performer: "a", path: ["rightUpperArm"] },
            ...(kind === "fistPump"
              ? [{ type: "site" as const, performer: "a", path: ["fistRight"] }]
              : kind === "stretch"
                ? [
                    { type: "site" as const, performer: "a", path: ["palmLeft"] },
                    { type: "site" as const, performer: "a", path: ["palmRight"] },
                  ]
                : []),
          ];
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "self",
              location: LOCATION,
              performers: [{ subject: "a", body: subject }],
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "selfAction",
                location: LOCATION,
                ...AutoMovieMotionHumanExpression.selfAction(actionParams),
              }),
            },
            { shapes: ["a"], keypoints: ["a"], polygon: ["a"], frames },
          );
          const strokeStart = TouchVerdicts.event(reader, "a", "strokeStart", "selfAction");
          const strokeEnd = TouchVerdicts.event(reader, "a", "strokeEnd", "selfAction");
          const held = kind === "fistPump" ? strokeEnd : (strokeStart + strokeEnd) / 2;
          const sample = requireValue(reader.read({ filmSecond: held }));
          const actorFrames = sample.performers.find((actor) => actor.id === "a")?.frames ?? [];
          const findFrame = (type: "joint" | "site", key: string) => {
            const f = actorFrames.find((row) => row.type === type && row.path.length === 1 && row.path[0] === key);
            if (f === undefined) throw new Error(`Missing ${type} frame ${key} at ${held} s.`);
            return f.world;
          };
          const top = findFrame("site", "crown").translation.y;
          const raised: readonly AutoMovieHumanSide[] = kind === "fistPump" ? ["right"] : ["left", "right"];
          const verdicts: IMotionCaptureCase.IVerdict[] = [...everydayVerdicts.standard({ motion, reader }, "a")];
          for (const side of raised) {
            const hand = findFrame("joint", `${side}Hand`).translation;
            const shoulder = findFrame("joint", `${side}UpperArm`).translation;
            if (kind === "fistPump") {
              const fist = findFrame("site", "fistRight").translation.y;
              verdicts.push({
                name: `${side} fist within a hand length of the eyes' height`,
                passed: Math.abs(fist - measure.eyeHeight) <= measure.hand,
                detail: `${((fist - measure.eyeHeight) * 1000).toFixed(1)} mm`,
              });
              continue;
            }
            verdicts.push({
              name: `${side} hand above the head`,
              passed: hand.y > top,
              detail: `${((hand.y - top) * 1000).toFixed(1)} mm above`,
            });
            if (kind === "stretch") {
              const palmRot = findFrame("site", side === "left" ? "palmLeft" : "palmRight").rotation;
              const up = AutoMovieGeometryQuaternion.rotateVector(palmRot, { x: 0, y: 0, z: 1 }).y;
              verdicts.push({
                name: `${side} fingers point up within 45 deg`,
                passed: up >= Math.SQRT1_2,
                detail: `${((Math.acos(Math.min(1, up)) * 180) / Math.PI).toFixed(1)} deg`,
              });
            } else {
              verdicts.push({
                name: `${side} fist outside its shoulder`,
                passed: Math.abs(hand.x) > Math.abs(shoulder.x),
                detail: `${((Math.abs(hand.x) - Math.abs(shoulder.x)) * 1000).toFixed(1)} mm`,
              });
            }
          }
          if (kind === "fistPump") {
            const pumps = reader.actions
              .filter((row) => row.performer === "a")
              .flatMap((row) => row.events)
              .filter((e) => /^pump\d+$/.test(e.name)).length;
            verdicts.push({ name: `pumps ${count} times`, passed: pumps === count, detail: `${pumps} pump events` });
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [[strokeStart, "strokeStart"], [strokeEnd, "strokeEnd"]]),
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
