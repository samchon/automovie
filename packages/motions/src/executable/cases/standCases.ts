import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { here } from "../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";

const soles = ["heelLeft", "toeLeft", "heelRight", "toeRight"] as const;
const floor: Motion.ComparisonFrame = {
  type: "point", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 },
};

/** Stand on a diagonal for two seconds and check each displayed body at rest. */
export function* standCases(
  names: readonly (string | IAutoMovieHumanInput)[] = ["f-small", "m-average", "m-tall"],
  label: string = "stand",
): Generator<IMotionCaptureCase> {
  const compiler = new AutoMovieCompiler();
  try {
    const location = here();
    const performers = names.map((body, i) => {
      const offset = (i - (names.length - 1) / 2) * 0.8;
      return { subject: `s${i}`, body, at: { x: offset, y: 0, z: offset } };
    });
    const ids = performers.map(({ subject }) => subject);
    const stand = AutoMovieMotionHumanEveryday.stand({ hold: 2 });
    const { source, bodies } = capturePerformance({
      location, name: label, seed: "stand", performers,
      composition: ids.map((id) => AutoMovieMotionHumanChain.subject(id).play({
        id: "stand", location, ...stand,
      })),
    });
    const played = compiler.motion.author.prepare(source, { polygon: ids, keypoints: ids, shapes: ids });
    const reader = requireValue(played);
    const at = { filmSecond: reader.interval.end };
    // An unavailable sole socket must not hide the independent alignment readings.
    const balance = compiler.motion.author.prepare(source, { keypoints: ids, shapes: ids, mass: ids });
    const feet = compiler.motion.author.prepare(source, {
      frames: ids.flatMap((performer) => soles.map((site): Reader.IFrameRequest =>
        ({ type: "site", performer, path: [site] }))),
    });
    const verdicts: IMotionCaptureCase.IVerdict[] = [];
    for (const performer of ids) {
      const body = bodies.get(performer)!;
      function check(
        label: string, first: Motion.ComparisonFrame, second: Motion.ComparisonFrame,
        measure: Motion.IFrameComparison["measure"], low: number, high: number,
        film: Reader,
      ): void {
        const result = compiler.motion.audit.compareFrames(film, { first, second, measure, at });
        verdicts.push({
          name: `${body.id} ${label}`,
          passed: result.success && result.value.value >= low && result.value.value <= high,
          detail: result.success ? `${result.value.value} in [${low}, ${high}]` : JSON.stringify(result.errors),
        });
      }
      const hips: Motion.ComparisonFrame = {
        type: "midpoint", performer, bones: ["leftUpperLeg", "rightUpperLeg"],
      };
      const head: Motion.ComparisonFrame = { type: "joint", performer, path: ["head"] };
      // Kendall's plumb line, with the head joint as the ear proxy.
      check("shoulders within 3 cm of the hips' vertical", hips,
        { type: "midpoint", performer, bones: ["leftUpperArm", "rightUpperArm"] },
        "depth", -0.03, 0.03, reader);
      check("ear within 3 cm of the hips' vertical", hips, head, "depth", -0.03, 0.03, reader);
      check("head level within 2 degrees", head, floor, "elevation", -2, 2, reader);
      // Winter (1995), quiet standing.
      const balanceGate = "centre of mass 2 to 6 cm ahead of the ankles";
      if (balance.success)
        check(balanceGate,
          { type: "midpoint", performer, bones: ["leftFoot", "rightFoot"] },
          { type: "centerOfMass", performer }, "depth", 0.02, 0.06, balance.value);
      else verdicts.push({
        name: `${body.id} ${balanceGate}`, passed: false, detail: JSON.stringify(balance.errors),
      });
      if (feet.success)
        for (const site of soles)
          check(`${site} on the floor`, floor,
            { type: "site", performer, path: [site] }, "rise", -Tolerance.FILM_SITE, Tolerance.FILM_SITE, feet.value);
      else verdicts.push({
        name: `${body.id} heel and toe heights`, passed: false, detail: JSON.stringify(feet.errors),
      });
    }
    yield captureFigures(compiler, reader, bodies, {
      name: label,
      times: [
        { time: reader.interval.start, label: "start" },
        { time: 0.5, label: "settled" },
        { time: at.filmSecond, label: "end" },
      ],
      verdicts,
      diagnostics: [
        ...(played.warnings ?? []), ...(feet.warnings ?? []), ...(feet.success ? [] : feet.errors),
        ...(balance.warnings ?? []), ...(balance.success ? [] : balance.errors),
      ],
    });
  } catch (error) {
    yield {
      name: label, times: [], performers: [],
      verdicts: [{ name: "planned", passed: false, detail: String(error) }],
      ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
    };
  } finally {
    compiler.close();
  }
}
