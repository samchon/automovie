import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { captureFigures } from "../captureFigures";
import { requireValue } from "../requireValue";
import { captureTimes } from "../captureTimes";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { judgeMotionFeaturePromise } from "./judgeMotionFeaturePromise";
import { playMotionFeatureCase } from "./playMotionFeatureCase";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";

/** Keep compiler failures distinct from a promised refusal of an action. */
export function checkMotionFeatureCase(
  compiler: AutoMovieCompiler,
  feature: IMotionFeatureCase,
): IMotionCaptureCase {
  const { name } = feature;
  try {
    const { performers, promises } = feature;
    if (performers.length === 0 || promises.length === 0)
      throw new Error("A case states at least one performer and one promise.");
    // A play writes its own events, so their order says nothing about a body that never moved.
    // The reason is the whole finding: no trace of this throw tells its author more.
    if (promises.every(({ type }) => type === "order" || type === "last"))
      return {
        name, times: [], performers: [],
        verdicts: [{
          name: "planned", passed: false,
          detail: "A case promises something that a body or a prop shows besides the times of its events.",
        }],
      };
    const refusal = promises.find((promise) => promise.type === "refuse");
    if (refusal !== undefined && promises.length !== 1)
      throw new Error("A refusal must be the case's only promise.");
    const stage = playMotionFeatureCase.stage(compiler, feature);
    const played = playMotionFeatureCase(compiler, feature, stage);
    if (refusal !== undefined)
      return {
        name, times: [], performers: [],
        verdicts: [judgeRefusal(refusal, played.success ? [] : played.errors)],
      };
    const reader = requireValue(played);
    const cast = performers.map(({ subject }) => subject);
    const audit = stage.entry.motion.audit.humanVerdicts(reader, { numerator: 24, denominator: 1 });
    const report = audit.success ? audit.value : undefined;
    return captureFigures(stage.entry, reader, stage.bodies, {
      name,
      times: captureTimes(reader.interval, feature.drawn ?? 0.25, listNamed(reader, promises, cast[0]!)),
      solids: Object.entries(stage.solids ?? {}).map(([id, shapes]) => ({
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
          : [judgeMotionFeaturePromise(stage.entry.motion, reader, promise, cast, stage.measured, (prop) => stage.solids?.[prop] ?? [])]),
      ],
      diagnostics: [...(played.warnings ?? []), ...(audit.success ? [] : audit.errors), ...(audit.warnings ?? [])],
    });
  } catch (error) {
    const missing: boolean = error instanceof MissingMotionFeatureInput;
    // A finding names its own path; an unexpected throw is found only by its trace.
    const unexpected: boolean = !missing && !(error instanceof AggregateError);
    return {
      name, times: [], performers: [],
      verdicts: [{
        name: missing ? "missing authored input" : "planned",
        passed: false,
        detail: unexpected && error instanceof Error ? error.stack ?? String(error) : String(error),
      }],
      ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
    };
  }
}

function judgeRefusal(
  promise: IMotionFeaturePromise.IRefuse,
  errors: readonly IAutoMovieCompilerMotion.IFinding[],
): IMotionCaptureCase.IVerdict {
  const first = errors[0];
  const axis = !first ? undefined : "axis" in first ? first.axis :
    first.domain === "compiler" && first.producer.startsWith("motion.") &&
    (first.kind === "reference" || first.kind === "reach" || first.kind === "range" || first.kind === "affordance" ||
      first.kind === "timing")
      // The input is named by its field, whichever of its rows is refused.
      ? first.segments.filter((segment) => typeof segment === "string").at(-1) : undefined;
  return {
    name: `refused on ${promise.axis}`,
    passed:
      first !== undefined && axis === promise.axis &&
      (!("value" in promise) || first.value === promise.value),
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
    const label: string = nameOf(instant);
    const known: string | undefined = named.get(time);
    if (known === undefined) named.set(time, label);
    else if (!known.split(", ").includes(label))
      named.set(time, `${known}, ${label}`);
  }
  for (const promise of promises) {
    if (promise.type === "order" || promise.type === "extreme" || promise.type === "lands") promise.instants.forEach(add);
    else if (promise.type === "last" || promise.type === "travel" || promise.type === "launch")
      [promise.from, promise.to].forEach(add);
    else if (promise.type === "turned")
      [promise.from, promise.about.at, promise.to].forEach(add);
    else if (promise.type === "end" || promise.type === "refuse" || promise.type === "scatter") continue;
    else if (promise.during.type === "at") promise.during.instants.forEach(add);
    else [promise.during.from, promise.during.to].forEach(add);
  }
  return [...named];
}

/** An instant's name on a drawn frame. */
function nameOf(instant: IMotionFeatureCase.Instant): string {
  if (typeof instant === "string") return instant;
  if (instant.type === "film") return `film ${instant.bound}`;
  if (instant.type === "event") return instant.event;
  if (instant.type === "after") return `${instant.seconds} s after ${nameOf(instant.of)}`;
  return `${instant.share} from ${nameOf(instant.from)} to ${nameOf(instant.to)}`;
}

/** The colour props are drawn in. */
const PROP_COLOR: number = 0x8a6a4a;
