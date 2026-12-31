import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantNamed,
  IAutoMovieNumberShared,
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieStagingKeys,
  IAutoMovieStagingNumber,
  IAutoMovieStagingRun,
} from "@automovie/interface";

/** Express the run in keyed cubics. Bind inputs after unrolling, once per group occurrence. */
export function writeRun(
  { run: _, ...group }: IAutoMovieStagingGroup,
  run: IAutoMovieStagingRun,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  path: AutoMovieGeometryRigReadingOperations.ReadingPath,
): IAutoMovieStagingGroup {
  const { begin, end, id, body, of, axis, ramp } = run;
  const { label, location, statements } = group;
  const before: number = report.errors.length;
  if (ramp !== undefined)
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "ramp", "share"], ramp.share, { above: 0, below: 0.5 });
  if (typeof run.duration === "number")
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "duration"], run.duration, { above: 0, unit: "s" });
  if (typeof ramp?.seconds === "number")
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "ramp", "seconds"], ramp.seconds, { above: 0, unit: "s" });
  if (report.errors.length !== before) return group;

  const prefix: string = label === undefined ? "" : `@${label}/`;
  const start: IAutoMovieInstantNamed = { type: "instant", id: prefix + begin };
  const finish: IAutoMovieInstantNamed = { type: "instant", id: prefix + end };
  const duration: IAutoMovieNumberShared = bind("duration", run.duration, true);
  const from: IAutoMovieNumberShared = bind("from", run.from);
  const to: IAutoMovieNumberShared = bind("to", run.to);
  const rise: IAutoMovieNumberShared | undefined = ramp === undefined ? undefined : bind("rise", {
    type: "sum",
    terms: [{ value: { type: "least", terms: [
      { value: bind("ramp", ramp.seconds, true) },
      { value: duration, factor: ramp.share },
    ] } }],
  }, true);
  // Each ramp covers half the distance covered at the constant rate.
  const rate: IAutoMovieNumberShared = bind("rate", {
    type: "sum",
    terms: [{ value: to }, { value: from, factor: -1 }],
    by: [{ terms: rise === undefined ? [{ value: duration }] : [
      { value: duration }, { value: rise, factor: -1 },
    ], power: -1 }],
  });
  const keys: IAutoMovieStagingKeys.IKey[] = [key(start, from, rise ? 0 : rate)];
  if (rise !== undefined) {
    const advance: IAutoMovieNumberShared = bind("advance", {
      type: "sum", terms: [{ value: rate, factor: [rise, 0.5] }],
    });
    keys.push(
      key({ ...start, offset: rise }, sum(from, advance, 1), rate),
      key({ ...finish, offset: sum(0, rise, -1) }, sum(to, advance, -1), rate),
    );
  }
  keys.push(key(finish, to, rise ? 0 : rate));
  const source = location === undefined ? {} : { location };
  return {
    ...group,
    statements: [
      ...statements,
      { type: "instant", id: end, ...source, bounds: [{ after: start, least: duration, most: duration }] },
      { type: "keys", id, ...source, body, pace: { type: "keyed" }, keys },
    ],
  };

  function bind(name: string, number: IAutoMovieStagingNumber, positive: boolean = false): IAutoMovieNumberShared {
    return { type: "shared", id: `${prefix}${id}.${name}`, number, ...(positive ? { positive: true } : {}) };
  }

  function key(
    at: IAutoMovieInstantNamed,
    value: IAutoMovieStagingNumber,
    speed: IAutoMovieStagingNumber,
  ): IAutoMovieStagingKeys.IKey {
    return { at, values: [{ of, ...(axis === undefined ? {} : { axis }), value, rate: speed }] };
  }

  function sum(
    first: IAutoMovieStagingNumber,
    second: IAutoMovieStagingNumber,
    factor: number,
  ): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
    return { type: "sum", terms: [{ value: first }, { value: second, factor }] };
  }
}
