import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import { AutoMovieMotionHumanVerdicts } from "../../../audit/AutoMovieMotionHumanVerdicts";
import { formatHumanRefusal } from "../../../internal/human-refusal-diagnostics/formatHumanRefusal";
import { AutoMovieMotionHumanPerformance } from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "../FamilyCaseKit";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { judgeMotionFeaturePromise } from "./judgeMotionFeaturePromise";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";

/**
 * Play one feature case through the compiler and judge it.
 *
 * Every case is held to the same bounds, which
 * `AutoMovieMotionHumanVerdicts.read` reads on the film: contact, slip,
 * clearance, joint range, continuity and balance. Then each promise of the
 * case's own action is judged. A refused case fails with its findings, unless a
 * refusal on that axis is what it promises.
 *
 * @param feature The case.
 * @returns The capture the motion harness reports, and draws when asked.
 */
export function checkMotionFeatureCase(
  feature: IMotionFeatureCase,
): IMotionCaptureCase {
  const { name, performers, promises } = feature;
  if (performers.length === 0 || promises.length === 0)
    return FamilyCaseKit.refused(
      name,
      new Error("A case states at least one performer and one promise."),
    );
  const people: readonly FamilyCaseKit.IBody[] = performers.map(
    ({ body }): FamilyCaseKit.IBody => FamilyCaseKit.body(body),
  );
  const played: ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> =
    playMotionFeatureCase(feature, people);
  const refusal: IMotionFeaturePromise.IRefuse | undefined = promises.find(
    (promise): promise is IMotionFeaturePromise.IRefuse =>
      promise.type === "refuse",
  );
  if (refusal !== undefined)
    return {
      name,
      times: [],
      performers: [],
      verdicts: [judgeRefusal(refusal, played.success ? [] : played.errors)],
    };
  if (!played.success) return FamilyCaseKit.declined(name, played);
  const film: IAutoMovieMotionHumanPerformance.IView = played.value;
  const report: IAutoMovieMotionHumanVerdicts.IReport =
    AutoMovieMotionHumanVerdicts.read(film);
  return {
    name,
    times: FamilyCaseKit.times(film, 0.25, listNamed(film, promises)),
    performers: people.map(
      ({ man }, i): IMotionCaptureCase.IPerformer =>
        FamilyCaseKit.figure(film, man, performers[i]!.subject),
    ),
    solids: (feature.props ?? []).map(
      (prop: IAutoMovieMotionHumanProp): IMotionCaptureCase.ISolid =>
        FamilyCaseKit.solid(film, prop, PROP_COLOR),
    ),
    verdicts: [
      {
        name: "bounds of every motion",
        passed: report.clean,
        detail: AutoMovieMotionHumanVerdicts.describe(report),
      },
      ...promises.flatMap((promise): IMotionCaptureCase.IVerdict[] =>
        promise.type === "refuse"
          ? []
          : [judgeMotionFeaturePromise(film, promise)],
      ),
    ],
    ...(played.warnings === undefined
      ? {}
      : { diagnostics: played.warnings }),
  };
}

/**
 * Play a case's staging through the compiler, without judging it: to compare
 * what two stagings compile to, such as the same case under two seeds.
 *
 * @param feature The case.
 * @param people Its performers' bodies, as `FamilyCaseKit.body` builds them;
 *   built here when absent.
 * @returns The compiler's result.
 */
export function playMotionFeatureCase(
  feature: IMotionFeatureCase,
  people: readonly FamilyCaseKit.IBody[] = feature.performers.map(
    ({ body }): FamilyCaseKit.IBody => FamilyCaseKit.body(body),
  ),
): ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> {
  const { name, seed, performers, promises: _promises, ...staging } = feature;
  return AutoMovieMotionHumanPerformance.prepare({
    ...staging,
    seed: seed ?? name,
    performers: performers.map((person, i) => ({
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
      ...person,
      body: people[i]!.body,
    })),
  });
}

function judgeRefusal(
  promise: IMotionFeaturePromise.IRefuse,
  errors: readonly IAutoMovieMotionError[],
): IMotionCaptureCase.IVerdict {
  return {
    name: `refused on ${promise.axis}`,
    passed:
      errors[0]?.axis === promise.axis &&
      (!("value" in promise) || errors[0]?.value === promise.value),
    detail:
      errors.length === 0
        ? "the compiler played it"
        : errors.map((error): string => formatHumanRefusal(error)).join("\n"),
  };
}

/** The promised instants, drawn under their names. */
function listNamed(
  film: IAutoMovieMotionHumanPerformance.IView,
  promises: readonly IMotionFeaturePromise[],
): [number, string][] {
  const named: Map<number, string> = new Map();
  function add(instant: IMotionFeatureCase.Instant): void {
    const time: number | string = readMotionFeatureInstant(film, instant);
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
