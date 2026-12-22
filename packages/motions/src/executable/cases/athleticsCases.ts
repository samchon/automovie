import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { refusedCapture } from "./refusedCapture";
import { StanceVerdicts } from "./StanceVerdicts";

type Sprint = Omit<
  Extract<AutoMovieMotionHumanSport.ISprintStart, { drive?: never }>,
  "front" | "hold" | "on"
>;

interface IAthleticsStage {
  sprint?: Sprint;
}

const RATE = { numerator: 24, denominator: 1 } as const;

const LEGS: Record<
  AutoMovieHumanSide,
  readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone, AutoMovieHumanoidBone]
> = {
  left: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  right: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
};

/*
 * Capture case of the sprint start: `athletics-set`, the crouch from quiet
 * standing into the set position, held 1.5 s to the gun.
 *
 * It reports foot slip at most 5 mm in the set and no range-of-motion
 * overshoot; through the hold, the front knee's included angle within 10
 * degrees of 90 and the rear knee's within one standard deviation (11 degrees)
 * of 117 (Cavedon et al. 2019, table 2, anthropometry-driven setting). Each
 * bridge hand's thumb and index distal phalanges stay within 10 mm of the
 * floor, and the centre of mass stays its sex's distance behind the line
 * within 1 mm: 22.9 cm for a man (Slawinski et al. 2010), 16.2 cm for a woman
 * (Ciacci et al. 2017).
 */
export function* athleticsCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: IAthleticsStage = {},
): Iterable<IMotionCaptureCase> {
  const location = { file: "packages/motions/src/executable/cases/athleticsCases.ts", line: 70, column: 13 };
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const name = `athletics-set${bodies.length === 1 ? "" : `-${id}`}`;
    if (!stage.sprint) {
      yield refusedCapture(
        name,
        "Sprint start needs measured leg length, start line, landmarks, body poses and phase times.",
      );
      continue;
    }
    const compiler = new AutoMovieCompiler();
    try {
      const body = captureBody(input, location);
      const sex = body.parameters?.body.anatomy.sex;
      if (sex === undefined) throw new Error(`Missing declared sex for ${id}.`);
      const footLength = requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "footLength" }));
      const { source, bodies: cast } = capturePerformance({
        name, location, seed: "athletics",
        performers: [{ subject: "a", body }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "athletics", location,
          ...AutoMovieMotionHumanSport.athletics({ ...stage.sprint, front: "left", hold: 1.5 }),
        }),
      });
      const { motion } = compiler;
      const played = motion.author.prepare(source, {
        shapes: ["a"], keypoints: ["a"], polygon: ["a"], mass: ["a"],
      });
      const reader = requireValue(played);
      const set = readMotionFeatureInstant(reader, { type: "event", action: "athletics", subject: "a", event: "set" });
      if (typeof set === "string") throw new Error(set);
      const gun = readMotionFeatureInstant(reader, { type: "event", action: "athletics", subject: "a", event: "gun" });
      if (typeof gun === "string") throw new Error(gun);
      const sampling: IAutoMovieCompilerMotion.ISampling = {
        interval: { start: set, end: gun }, rate: RATE,
      };
      const playback: everydayVerdicts.IPlayback = { motion, reader };
      function knee(side: AutoMovieHumanSide, want: number, limit: number): IMotionCaptureCase.IVerdict {
        const { min, max } = StanceVerdicts.includedRange(playback, "a", ...LEGS[side], sampling);
        return everydayVerdicts.within(
          `${side} knee's included angle off ${want} deg through the set`,
          Math.max(Math.abs(min.value - want), Math.abs(max.value - want)),
          limit,
          "deg",
        );
      }
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard(playback, "a"),
        knee("left", 90, 10),
        knee("right", 117, 11),
      ];
      for (const side of ["left", "right"] as const)
        for (const digit of ["Thumb", "Index"] as const) {
          const bone: AutoMovieHumanoidBone = `${side}${digit}Distal`;
          let worst = 0;
          for (let frame = 0; set + frame / RATE.numerator <= gun + 1e-9; ++frame) {
            const extent = requireValue(motion.audit.boneExtent(reader, {
              subject: "a", bones: [bone], along: { x: 0, y: 1, z: 0 },
              at: { filmSecond: set + frame / RATE.numerator },
            }));
            worst = Math.max(worst, Math.abs(extent.min));
          }
          verdicts.push(everydayVerdicts.within(`${side} ${digit.toLowerCase()} on the floor`, worst, 0.01, "mm"));
        }
      const centre: IAutoMovieCompilerMotion.ICenterOfMass = { type: "centerOfMass", performer: "a" };
      const line: IAutoMovieCompilerMotion.IPoint = { type: "point", point: { x: 0, y: 0, z: footLength } };
      const minBehind = requireValue(motion.audit.compareFrames(reader, {
        first: centre, second: line, measure: "depth", extremum: "minimum", at: sampling,
      })).value;
      const maxBehind = requireValue(motion.audit.compareFrames(reader, {
        first: centre, second: line, measure: "depth", extremum: "maximum", at: sampling,
      })).value;
      const targetBehind = { female: 0.162, male: 0.229 }[sex];
      verdicts.push(
        everydayVerdicts.within(
          "centre of mass behind the start line",
          Math.max(Math.abs(minBehind - targetBehind), Math.abs(maxBehind - targetBehind)),
          0.001,
          "mm",
        ),
      );
      yield captureFigures(compiler, reader, cast, {
        name, verdicts,
        times: captureTimes(reader.interval, 0.125, [[set, "set"], [gun, "gun"]]),
        diagnostics: played.warnings ?? [],
      });
    } catch (error) {
      yield {
        ...refusedCapture(name, error),
        ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
      };
    } finally {
      compiler.close();
    }
  }
}
