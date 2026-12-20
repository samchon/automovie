import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion,
  IAutoMovieError,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { captureTimes } from "../captureTimes";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { judgeMotionFeaturePromise } from "./judgeMotionFeaturePromise";
import { featureBodies, playMotionFeatureCase } from "./playMotionFeatureCase";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";

/** Keep compiler failures distinct from a promised refusal of an action. */
export function checkMotionFeatureCase(
  compiler: AutoMovieCompiler,
  feature: IMotionFeatureCase,
): IMotionCaptureCase {
  const { name, performers, promises } = feature;
  try {
    if (performers.length === 0 || promises.length === 0)
      throw new Error("A case states at least one performer and one promise.");
    const bodies = featureBodies(feature);
    const played = playMotionFeatureCase(compiler, feature, bodies);
    const refusal = promises.find((promise) => promise.type === "refuse");
    if (refusal !== undefined)
      return {
        name, times: [], performers: [],
        verdicts: [judgeRefusal(refusal, played.success ? [] : played.errors)],
      };
    const reader = requireValue(played);
    const cast = performers.map(({ subject }) => subject);
    const audit = compiler.motion.humanVerdicts(reader, { numerator: 24, denominator: 1 });
    const report = audit.success ? audit.value : undefined;
    return {
      name,
      times: captureTimes(reader.interval, 0.25, listNamed(reader, promises, cast[0]!)),
      performers: performers.map(({ subject: id }, index) => {
        const body = bodies[index]!;
        const bones = requireValue(compiler.model.product(body, { type: "polygonBind" }));
        const profile = requireValue(compiler.model.product(body, { type: "profile" }));
        return {
          id, body: { bones, profile },
          pose(filmSecond) {
            const actor = requireValue(reader.read({ filmSecond })).performers.find((row) => row.id === id);
            if (!actor?.polygon) throw new Error(`Missing polygon placements for ${id}.`);
            const compression = actor.motion?.pose.compression;
            return { posed: [...actor.polygon], ...(compression === undefined ? {} : { compression }) };
          },
        };
      }),
      solids: Object.entries(feature.solids ?? {}).map(([id, shapes]) => ({
        id, shapes, color: PROP_COLOR,
        frame: (filmSecond) => requireValue(reader.prop(id, { filmSecond })),
      })),
      verdicts: [
        {
          name: "bounds of every motion",
          passed: report?.clean === true,
          detail: JSON.stringify(audit.success ? audit.value : audit.errors),
        },
        ...promises.flatMap((promise) => promise.type === "refuse" ? []
          : [judgeMotionFeaturePromise(compiler.motion, reader, promise, cast)]),
      ],
      diagnostics: [...(played.warnings ?? []), ...(audit.success ? [] : audit.errors), ...(audit.warnings ?? [])],
    };
  } catch (error) {
    return {
      name, times: [], performers: [],
      verdicts: [{ name: "planned", passed: false, detail: String(error) }],
      ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
    };
  }
}

function requireValue<T, E extends IAutoMovieError, F>(result: IAutoMovieResult<T, E, F>): T {
  if (!result.success) throw new AggregateError([...result.errors, ...(result.warnings ?? [])], JSON.stringify(result.errors));
  return result.value;
}

function judgeRefusal(
  promise: IMotionFeaturePromise.IRefuse,
  errors: readonly IAutoMovieCompilerMotion.IFinding[],
): IMotionCaptureCase.IVerdict {
  return {
    name: `refused on ${promise.axis}`,
    passed:
      errors[0] !== undefined && "axis" in errors[0] && errors[0].axis === promise.axis &&
      (!("value" in promise) || errors[0]?.value === promise.value),
    detail:
      errors.length === 0
        ? "the compiler played it"
        : JSON.stringify(errors),
  };
}

/** The promised instants, drawn under their names. */
function listNamed(
  film: IAutoMoviePerformanceReader,
  promises: readonly IMotionFeaturePromise[],
  first: string,
): [number, string][] {
  const named: Map<number, string> = new Map();
  function add(instant: IMotionFeatureCase.Instant): void {
    const time: number | string = readMotionFeatureInstant(film, instant, first);
    if (typeof time === "string") return;
    const label: string =
      typeof instant === "string"
        ? instant
        : instant.type === "film"
          ? `film ${instant.bound}`
          : instant.event;
    const known: string | undefined = named.get(time);
    if (known === undefined) named.set(time, label);
    else if (!known.split(", ").includes(label))
      named.set(time, `${known}, ${label}`);
  }
  for (const promise of promises) {
    if (promise.type === "order") promise.instants.forEach(add);
    else if (promise.type === "last" || promise.type === "travel")
      [promise.from, promise.to].forEach(add);
    else if (promise.type === "end" || promise.type === "refuse") continue;
    else if (promise.during.type === "at") promise.during.instants.forEach(add);
    else [promise.during.from, promise.during.to].forEach(add);
  }
  return [...named];
}

/** The colour props are drawn in. */
const PROP_COLOR: number = 0x8a6a4a;
