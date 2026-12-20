import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanTouchEffector,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTouch } from "../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { affectionCasePerformers } from "./internal/affectionCasePerformers";
import { everydayVerdicts } from "./internal/everydayVerdicts";

type TouchRow = "pat-head" | "tap-shoulder" | "stroke-arm" | "cup-cheek" | "rub-back";

export namespace affectionCases {
  export interface ITouchEntry {
    touch: AutoMovieMotionHumanTouch.ITouch;
    effector: IAutoMovieMotionHumanTouchEffector.IEffector;
    region: AutoMovieHumanoidRegion;
    lift: boolean;
    travel: boolean;
    count?: number;
  }
  export interface IStage {
    touch?: Partial<Record<TouchRow, ITouchEntry>>;
    kiss?: Partial<Record<"cheekLeft" | "forehead", Omit<AutoMovieMotionHumanTouch.IKiss, "target">>>;
    highFive?: Omit<AutoMovieMotionHumanTouch.IFive, "role" | "participants">;
  }
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/affectionCases.ts",
  line: 39,
  column: 3,
} as const;

const TOUCH_ROWS: readonly [TouchRow, boolean][] = [
  ["pat-head", true],
  ["tap-shoulder", true],
  ["stroke-arm", true],
  ["cup-cheek", true],
  ["rub-back", false],
];

/*
 * Capture cases of affectionate and social touch between two polygon men of the
 * same body: `a` touches, `b` stands.
 */
export function* affectionCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: affectionCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);

      for (const [label, facing] of TOUCH_ROWS) {
        const name: string = `affection-${label}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const entry = need(stage.touch?.[label], `affection-${label} needs authored touch timing, hands and effector.`);
          const gap = facing ? 0.55 : 0.45;
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "affection",
              location: LOCATION,
              performers: affectionCasePerformers(subject, facing, gap),
              composition: [
                AutoMovieMotionHumanChain.subject("b").play({
                  id: "stand",
                  location: LOCATION,
                  ...AutoMovieMotionHumanEveryday.stand({ hold: 8 }),
                }),
                AutoMovieMotionHumanChain.subject("a").play({
                  id: "touch",
                  location: LOCATION,
                  ...AutoMovieMotionHumanTouch.touch(entry.touch),
                }),
              ],
            },
            {
              shapes: ["a", "b"],
              keypoints: ["a", "b"],
              polygon: ["a", "b"],
              frames: [
                TouchVerdicts.effectorFrame("a", "right", entry.effector),
                TouchVerdicts.regionFrame({ subject: "b", region: entry.region }),
              ],
            },
          );
          const region: TouchVerdicts.IRegion = { subject: "b", region: entry.region };
          const ready = TouchVerdicts.event(reader, "a", "ready", "touch");
          const relax = TouchVerdicts.event(reader, "a", "relax", "touch");
          const offAt = TouchVerdicts.prepareOff(reader, "a", "right", entry.effector, region, 0);
          const off = (t: number): number => Math.abs(offAt(t));
          const verdicts: IMotionCaptureCase.IVerdict[] = [
            ...everydayVerdicts.standard({ motion, reader }, "a"),
            ...everydayVerdicts.standard({ motion, reader }, "b"),
          ];
          if (entry.lift) {
            verdicts.push(TouchVerdicts.within("effector on the surface at arrival and leave", off, [ready, relax], 0.01));
            const count = entry.count ?? 3;
            const n = TouchVerdicts.touches(off, ready, relax, 0.01);
            verdicts.push({ name: `comes down ${count} times`, passed: n === count, detail: `${n} touches within 10 mm` });
          } else {
            const window: number[] = [];
            for (let t = ready; t <= relax + 1e-9; t += 1 / 24) window.push(Math.min(t, relax));
            verdicts.push(
              TouchVerdicts.within(
                "effector on the surface through the contact",
                entry.travel ? off : TouchVerdicts.prepareMiss(reader, "a", "right", entry.effector, region, 0),
                window,
                0.01,
              ),
            );
          }
          verdicts.push(TouchVerdicts.clearance(motion, reader, "a's right forearm clears b", reader.interval));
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

      for (const region of ["cheekLeft", "forehead"] as const) {
        const name: string = `affection-kiss-${region === "cheekLeft" ? "cheek" : "forehead"}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const kiss = need(stage.kiss?.[region], `${name} needs authored kiss timing.`);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "affection",
              location: LOCATION,
              performers: affectionCasePerformers(subject, true, 0.45),
              composition: [
                AutoMovieMotionHumanChain.subject("b").play({
                  id: "stand",
                  location: LOCATION,
                  ...AutoMovieMotionHumanEveryday.stand({ hold: 6 }),
                }),
                AutoMovieMotionHumanChain.subject("a").play({
                  id: "kiss",
                  location: LOCATION,
                  ...AutoMovieMotionHumanTouch.kiss({ ...kiss, target: { type: "site", entity: "b", site: region } }),
                }),
              ],
            },
            {
              shapes: ["a", "b"],
              keypoints: ["a", "b"],
              polygon: ["a", "b"],
              frames: [
                TouchVerdicts.regionFrame({ subject: "a", region: "mouth" }),
                TouchVerdicts.regionFrame({ subject: "b", region }),
              ],
            },
          );
          const contact = TouchVerdicts.event(reader, "a", "ready", "kiss");
          const lips = TouchVerdicts.preparePlace(reader, { subject: "a", region: "mouth" })(contact).point;
          const there = TouchVerdicts.preparePlace(reader, { subject: "b", region })(contact).point;
          const miss = AutoMovieGeometryVector3.distance(lips, there);
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [[contact, "contact"]]),
            verdicts: [
              ...everydayVerdicts.standard({ motion, reader }, "a"),
              ...everydayVerdicts.standard({ motion, reader }, "b"),
              everydayVerdicts.within(`lips on b's ${region} at contact`, miss, 0.01, "mm"),
            ],
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }

      {
        const name: string = `affection-high-five${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const five = need(stage.highFive, "affection-high-five needs authored high-five timing and meeting width.");
          const participants: AutoMovieMotionHumanTouch.IFive["participants"] = [
            { role: "initiator", performer: "a", action: "highFive", side: "right" },
            { role: "responder", performer: "b", action: "highFive", side: "right" },
          ];
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "affection",
              location: LOCATION,
              performers: affectionCasePerformers(subject, true, 0.7),
              composition: [
                AutoMovieMotionHumanChain.subject("a").play({
                  id: "highFive",
                  location: LOCATION,
                  ...AutoMovieMotionHumanTouch.highFive({ ...five, role: "initiator", participants }),
                }),
                AutoMovieMotionHumanChain.subject("b").play({
                  id: "highFive",
                  location: LOCATION,
                  ...AutoMovieMotionHumanTouch.highFive({ ...five, role: "responder", participants }),
                }),
              ],
            },
            {
              shapes: ["a", "b"],
              keypoints: ["a", "b"],
              polygon: ["a", "b"],
              frames: [
                { type: "site", performer: "a", path: ["palmRight"] },
                { type: "site", performer: "b", path: ["palmRight"] },
              ],
            },
          );
          const meet = TouchVerdicts.event(reader, "a", "meet", "highFive");
          const gap = AutoMovieGeometryVector3.distance(
            TouchVerdicts.preparePlace(reader, { subject: "a", region: "palmRight" })(meet).point,
            TouchVerdicts.preparePlace(reader, { subject: "b", region: "palmRight" })(meet).point,
          );
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [[meet, "meet"]]),
            verdicts: [
              ...everydayVerdicts.standard({ motion, reader }, "a"),
              ...everydayVerdicts.standard({ motion, reader }, "b"),
              everydayVerdicts.within("palms apart at meet", gap, 0.015, "mm"),
            ],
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
