import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type { IAutoMovieHumanInput } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { everydayVerdicts } from "./internal/everydayVerdicts";

type Timing = Pick<AutoMovieMotionHumanEveryday.ILook, "rise" | "fall">;

/** Each authored 1.2 second look needs its own turn and return durations. */
export function* everydayLookCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  timing?: readonly [Timing, Timing],
  suffix?: string,
): Generator<IMotionCaptureCase> {
  const turn = Quaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const points = [
    Quaternion.rotateVector(turn(50), { x: 0, y: 2.2, z: 2 }),
    { x: 0, y: 0, z: 1.2 },
  ];
  const location = { file: "packages/motions/src/executable/cases/everydayLookCases.ts", line: 39, column: 11 };
  const ids = ["side", "floor"] as const;
  for (const body of bodies) {
    const id = typeof body === "string" ? body : body.id;
    const name = `everyday-look${suffix ?? (bodies.length === 1 ? "" : `-${id}`)}`;
    const compiler = new AutoMovieCompiler();
    try {
      if (!timing)
        throw new Error("The two 1.2 s looks need authored rise and fall times for the side and floor targets.");
      let composition = AutoMovieMotionHumanChain.subject("a");
      for (const [index, position] of points.entries()) {
        const { rise, fall } = timing[index]!;
        composition = composition.play({
          id: ids[index]!, location,
          ...AutoMovieMotionHumanEveryday.look({
            target: { type: "world", transform: { position, rotation: Quaternion.identity() } },
            rise, hold: 1.2 - (rise + fall), fall,
          }),
        });
      }
      const { source, bodies: cast } = capturePerformance({
        name, seed: "everyday", location, performers: [{ subject: "a", body }], composition,
      });
      const { motion } = compiler;
      const played = motion.author.prepare(source, { polygon: ["a"], shapes: ["a"], keypoints: ["a"] });
      const reader = requireValue(played);
      const times = [{ time: reader.interval.start, label: "start" }];
      const verdicts: IMotionCaptureCase.IVerdict[] = [];
      for (const [index, point] of points.entries()) {
        const action = ids[index]!;
        const time = readMotionFeatureInstant(reader, { type: "event", subject: "a", action, event: "settled" });
        if (typeof time === "string") {
          verdicts.push({ name: `${action} settled`, passed: false, detail: time });
          continue;
        }
        times.push({ time, label: `${action} settled` });
        for (const eye of ["leftEye", "rightEye"]) {
          const target = `${eye} on target ${index}`;
          const aim = motion.audit.compareFrames(reader, {
            first: { type: "joint", performer: "a", path: [eye] },
            second: { type: "point", point }, at: { filmSecond: time }, measure: "aim",
          });
          verdicts.push(aim.success
            ? everydayVerdicts.within(target, aim.value.value, 2, "deg")
            : { name: target, passed: false, detail: JSON.stringify(aim.errors) });
        }
      }
      yield captureFigures(compiler, reader, cast, {
        name, times, targets: points.map((at) => ({ at, radius: 0.04, color: 0xd04040 })),
        verdicts: [...verdicts, ...everydayVerdicts.standard({ motion, reader }, "a")],
        diagnostics: played.warnings ?? [],
      });
    } catch (error) {
      yield {
        name, times: [], performers: [],
        verdicts: [{ name: "planned", passed: false, detail: String(error) }],
        ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
      };
    } finally {
      compiler.close();
    }
  }
}
