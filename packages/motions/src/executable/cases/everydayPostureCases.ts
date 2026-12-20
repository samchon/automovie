import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { need } from "./feature/need";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

export namespace everydayPostureCases {
  export interface IStage {
    sit?: Omit<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "seat">;
  }
}

/*
 * The everyday posture cases.
 *
 * - `everyday-seat`: sit on a seat at the popliteal height, shift along it and
 *   rise. The hips move by the shift's `by` toward its side within 5 mm.
 * - `everyday-bend` stays refused until the body `bend` action has a public
 *   template (#4862).
 */
export function everydayPostureCases(
  c: everydayCaseKit.IContext,
  wants: (name: string) => boolean,
  stage: everydayPostureCases.IStage = {},
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  if (wants("seat")) seat(c, out, stage);
  if (wants("bend"))
    out.push(
      FamilyCaseKit.refused(
        `everyday-bend${c.suffix}`,
        "The bend action has no public template (#4862).",
      ),
    );
  return out;
}

/* Sit, shift by 5 cm toward the right and rise. */
function seat(
  c: everydayCaseKit.IContext,
  out: IMotionCaptureCase[],
  stage: everydayPostureCases.IStage,
): void {
  const { measure, suffix, location } = c;
  const name: string = `everyday-seat${suffix}`;
  const by: number = 0.05;
  const prepared = FamilyCaseKit.attempt(out, name, () => {
    const sitTiming = need(stage.sit, "Seat case needs authored sit descent, forward, settle and hold durations.");
    const rehearsal = everydayCaseKit.one(
      c,
      `${name}-entry`,
      AutoMovieMotionHumanChain.subject("a"),
      [],
      { frames: [{ type: "joint", performer: "a", path: ["leftFoot"] }] },
    );
    const entry = requireValue(rehearsal.reader.read({ filmSecond: rehearsal.reader.interval.start }));
    const leftFoot = entry.performers.find((row) => row.id === "a")?.frames[0]?.world.translation;
    if (leftFoot === undefined) throw new Error("Missing entry leftFoot joint.");
    return everydayCaseKit.one(
      c,
      name,
      AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "sit",
          location,
          ...AutoMovieMotionHumanSeatedTransitions.sit({
            ...sitTiming,
            seat: {
              at: {
                x: 0,
                y: measure.ankleHeight + measure.shank - measure.thighRadius,
                z: leftFoot.z - 0.1,
              },
              yaw: 0,
              depth: 0.45,
            },
          }),
        })
        .play({
          id: "shift",
          location,
          ...AutoMovieMotionHumanSeatedTransitions.shift({
            by,
            seatOff: 0.16,
            seatContact: 0.71,
            seconds: 0.9,
          }),
        })
        .play({
          id: "rise",
          location,
          ...AutoMovieMotionHumanSeatedTransitions.rise({
            seatOff: 0.9,
            standing: 2.15,
            seconds: 2.5,
          }),
        }),
      [],
      {
        shapes: ["a"],
        keypoints: ["a"],
        polygon: ["a"],
        frames: [{ type: "joint", performer: "a", path: ["hips"] }],
      },
    );
  });
  if (prepared === null) return;
  const { motion, reader, bodies, warnings } = prepared;
  const actions = reader.actions.filter((row) => row.performer === "a");
  const shift = actions.find((row) => row.action === "shift");
  if (shift === undefined) throw new Error("Missing shift action.");
  const hipsAt = (filmSecond: number): number => {
    const sample = requireValue(reader.read({ filmSecond }));
    const frame = sample.performers.find((row) => row.id === "a")?.frames[0];
    if (frame === undefined) throw new Error(`Missing hips frame at ${filmSecond} s.`);
    return frame.world.translation.x;
  };
  const before = hipsAt(shift.interval.start);
  const after = hipsAt(shift.interval.end);
  // The performer faces +Z, so the right side is -X.
  const moved = before - after;
  out.push(FamilyCaseKit.figures(c.compiler, reader, bodies, {
    name,
    times: FamilyCaseKit.times(
      reader.interval,
      0.2,
      actions.map((row): [number, string] => [row.interval.start, `${row.action} start`]),
    ),
    verdicts: [
      {
        name: "the shift moves the hips by its distance within 5 mm",
        passed: Math.abs(moved - by) <= 0.005,
        detail: `${(moved * 1000).toFixed(1)} mm against ${by * 1000} mm`,
      },
      ...everydayVerdicts.standard({ motion, reader }, "a"),
    ],
    diagnostics: warnings,
  }));
}
