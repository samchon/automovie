import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDance,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import type { humanPolygonMan } from "../internal/humanPolygonMan";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Capture cases of the solo dance steps, eight beats at 120 bpm from quiet
 * standing.
 *
 * Every case reports foot slip at most 5 mm and no range-of-motion overshoot.
 * The issue's acceptance, that footfalls and accents land within one frame
 * (1/24 s) of the beat, is read on a 96 Hz grid as:
 *
 * - `dance-bounce`: the hips' lowest point of each beat within one frame of it;
 * - `dance-sway`: the hips' sideways extremes within one frame of beats;
 * - `dance-stepTouch`: each footfall (the first instant the ankle is within 2 mm
 *   of where it comes to rest) within one frame of its beat, and a footfall on
 *   every beat;
 * - `dance-boxStep`: the same two readings of its footfalls.
 * Parameter bodies: The bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* danceCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  const frame: number = 1 / 24;
  for (const id of bodies) {
    const man: humanPolygonMan.IPolygonMan = MotionBodies.population(id);
    const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      man.body.skeleton,
      man.body.profile,
    );
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    for (const kind of [
      "bounce",
      "sway",
      "stepTouch",
      "boxStep",
    ] as IAutoMovieMotionHumanDance.Kind[]) {
      const name: string = `dance-${kind}${suffix}`;
      let performance: IAutoMovieMotionHumanPerformance.IView;

      // Process boundary: a case that throws is reported as that case's refusal, and the remaining cases still run.
      try {
        performance = new AutoMovieMotionHumanPerformance({
          seed: "dance",
          performers: [
            {
              subject: "a",
              body,
              at: { x: 0, y: 0, z: 0 },
              yaw: 0,
              proficiency: { type: "level", level: "trained" as const },
            },
          ],
          composition: AutoMovieMotionHumanChain.subject("a").play({
            name: "dance",
            params: { ...figure(kind), bpm: 120, count: 8 },
            template: AutoMovieMotionHumanWorkout.dance,
          }).node,
        });
      } catch (error) {
        out.push(FamilyCaseKit.refused(name, error));
        continue;
      }
      const beats: number[] = [];
      for (let k: number = 1; k <= 8; k++)
        beats.push(TouchVerdicts.event(performance, "a", `beat${k}`));
      const bonesOf: ReturnType<typeof performance.bones> =
        performance.bones("a");
      function at(t: number, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
        return bonesOf(t)[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      }
      const grid: number[] = [];
      for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 96)
        grid.push(t);
      // The film seconds where a measure has a strict local extreme.
      function extremes(
        measure: (t: number) => number,
        sign: DanceCasesExtremesSign,
      ): number[] {
        const v: number[] = grid.map((t: number): number => sign * measure(t));
        const found: number[] = [];
        for (let i: number = 1; i + 1 < v.length; i++)
          if (v[i]! < v[i - 1]! && v[i]! <= v[i + 1]!) found.push(grid[i]!);
        return found;
      }
      // The worst distance from each instant of `of` to its nearest found
      // instant; with nothing to place, none is near, so the reading is
      // infinite rather than the empty maximum's -Infinity.
      function worst(found: readonly number[], of: readonly number[]): number {
        return of.length === 0
          ? Infinity
          : Math.max(
              ...of.map((b: number): number =>
                Math.min(
                  ...found.map((t: number): number => Math.abs(t - b)),
                  Infinity,
                ),
              ),
            );
      }
      const verdicts: IMotionCaptureCase.IVerdict[] = [
        ...everydayVerdicts.standard(performance, "a", body),
      ];
      function timed(label: string, value: number): void {
        verdicts.push({
          name: label,
          passed: value <= frame + 1e-9,
          detail: `${(value * 1000).toFixed(1)} ms (limit ${(frame * 1000).toFixed(1)} ms)`,
        });
      }
      switch (kind) {
        case "bounce":
          timed(
            "hips lowest within one frame of every beat",
            worst(
              extremes((t: number): number => at(t, "hips").y, 1),
              beats,
            ),
          );
          break;
        case "sway": {
          function x(t: number): number {
            return at(t, "hips").x;
          }
          const found: number[] = [...extremes(x, 1), ...extremes(x, -1)];
          timed(
            "hips at a side within one frame of a beat",
            worst(beats, found),
          );
          break;
        }
        case "stepTouch":
        case "boxStep": {
          const falls: number[] = [];
          for (const foot of [
            "leftFoot",
            "rightFoot",
          ] satisfies readonly AutoMovieHumanoidBone[]) {
            const pos: IAutoMovieVector3[] = grid.map((t: number) =>
              at(t, foot),
            );
            let moving: boolean = false;
            for (let i: number = 1; i < pos.length; i++) {
              const step: number = Math.hypot(
                pos[i]!.x - pos[i - 1]!.x,
                pos[i]!.y - pos[i - 1]!.y,
                pos[i]!.z - pos[i - 1]!.z,
              );
              if (step > 0.001) moving = true;
              else if (moving) {
                falls.push(grid[i]!);
                moving = false;
              }
            }
          }
          timed(
            "every footfall within one frame of a beat",
            falls.length === 0 ? Infinity : worst(beats, falls),
          );
          verdicts.push({
            name: "a footfall on every beat",
            passed: falls.length === beats.length,
            detail: `${falls.length} footfalls for ${beats.length} beats`,
          });
          break;
        }
      }
      out.push({
        name,
        times: TouchVerdicts.times(
          performance.end,
          0.125,
          beats.map((t: number, i: number): [number, string] => [
            t,
            `beat${i + 1}`,
          ]),
        ),
        performers: [TouchVerdicts.figure(performance, "a", man)],
        verdicts,
      });
    }
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}

/*
 * The figure `AutoMovieMotionHumanWorkout.dance` plays for a kind: a stepping
 * pattern as it is, a planted one with its excursion.
 * Parameter kind: The vocabulary's dance kind.
 * Returns: The figure without its tempo.
 */
function figure(
  kind: IAutoMovieMotionHumanDance.Kind,
): DanceCasesFigure {
  switch (kind) {
    case "bounce":
      return { kind, excursion: BOUNCE };
    case "sway":
      return { kind, excursion: SWAY };
    case "stepTouch":
    case "boxStep":
      return { kind };
  }
}

/*
 * Metres the hips drop on each beat of the bounce, and travel toward each foot
 * in the sway: a small knee bounce and a slightly wider sway, a social
 * dancer's easy groove, as the gallery's dance circle stages them. A staging
 * choice, not a measurement; the sway stays well inside half the stance.
 */
const BOUNCE: number = 0.04;

/*
 * See `BOUNCE`.
 */
const SWAY: number = 0.05;

/*
 * A dance figure without its tempo.
 */
type DanceCasesFigure =
  | Pick<AutoMovieMotionHumanWorkout.IDanceSteps, "kind">
  | Pick<AutoMovieMotionHumanWorkout.IDancePlanted, "kind" | "excursion">;

/*
 * The alternatives of `DanceCasesExtremesSign`'s site.
 */
type DanceCasesExtremesSign = 1 | -1;
