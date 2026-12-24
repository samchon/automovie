import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieRenderCapture } from "@automovie/render";
import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieCompilerMotion,
} from "@automovie/interface";

import { here } from "../internal/test/here";
import { AutoMovieMotionHumanChain } from "../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { captureBody } from "./cases/captureBody";
import { capturePerformance } from "./cases/capturePerformance";
import { requireValue } from "./cases/requireValue";
import { takeValue } from "./cases/takeValue";
import { CAPTURE_BODIES } from "./internal/CAPTURE_BODIES";

/**
 * Print what an author's shares and places come to on the bodies of the capture
 * sweep: every measured length of each body, and where the named places of its
 * skin and its contact places lie while it stands at the origin and faces +Z.
 *
 * `pnpm --filter @automovie/motions node:resolve --body f-small,m-tall --place
 * mouth,palmRight` names the bodies and the places. Without `--body` it goes
 * through all of them, and without `--place` it prints the lengths alone.
 * Lengths are metres and the mass is kilograms.
 */
export function motionResolve(argv: readonly string[]): void {
  const options = AutoMovieRenderCapture.readArguments(argv.filter((argument) => argument !== "--"));
  for (const key of options.keys())
    if (key !== "body" && key !== "place")
      throw new Error(`Unknown option --${key}; node:resolve takes --body and --place`);
  const bodies = names(options.get("body"));
  const places = names(options.get("place"));
  const compiler = new AutoMovieCompiler();
  try {
    for (const body of bodies.length === 0 ? CAPTURE_BODIES : bodies)
      console.log(JSON.stringify({ body, ...resolve(compiler, body, places) }, rounded, 2));
  } finally {
    compiler.close();
  }
}

/** The lengths of one body, and its places while it stands. */
function resolve(compiler: AutoMovieCompiler, body: string, places: readonly string[]) {
  const location = here();
  const measures = takeValue(
    compiler.model.product(captureBody(body, location), { type: "measure" }),
  );
  if (places.length === 0) return { measures };
  const { source } = capturePerformance({
    name: body,
    location,
    performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "stand",
      location,
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.1 }),
    }),
  });
  const frames = places.map((place) => ({
    type: "site" as const,
    performer: "a",
    path: [place as AutoMovieHumanoidRegion | AutoMovieHumanoidSocket] as [string],
  }));
  const reader = requireValue(compiler.motion.author.prepare(source, { frames }));
  const at = { filmSecond: reader.interval.start };
  const standing = Object.fromEntries(frames.map((frame) => [
    frame.path[0],
    Object.fromEntries(Object.entries(AXES).map(([axis, normal]) => [
      axis,
      requireValue(compiler.motion.audit.compareFrames(reader, {
        first: { type: "point", point: { x: 0, y: 0, z: 0 }, normal },
        second: frame,
        measure: "projection",
        at,
      })).value,
    ])),
  ]));
  return { measures, standing };
}

/** The world axes: the performer's left, up and ahead. */
const AXES: Readonly<Record<"left" | "up" | "ahead", NonNullable<
  Extract<IAutoMovieCompilerMotion.ComparisonFrame, { type: "point" }>["normal"]
>>> = {
  left: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
  ahead: { x: 0, y: 0, z: 1 },
};

/** The names of a comma-separated option. */
function names(option: string | undefined): readonly string[] {
  return (option ?? "").split(",").filter((name) => name !== "");
}

/** Lengths to a tenth of a millimetre. */
function rounded(_key: string, value: unknown): unknown {
  return typeof value === "number" ? Math.round(value * 10_000) / 10_000 : value;
}

motionResolve(process.argv.slice(2));
