import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantNamed,
  IAutoMovieNumberSum,
  IAutoMovieStagingBase,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPhasePose,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

/**
 * Expand a group's {@link IAutoMovieStagingPhasePose} into named instants in the parent
 * group and a lowered `base` statement inside the cuttable `into` child group.
 *
 * Keeps beat scheduling, naming (`<name>` for single-beat or settle keys, `<name><1-based>`
 * for repeated beats), and cuttable cancellation completely declarative without any
 * motion-specific logic.
 */
export function expandPhasePose(
  { phasePose: _, statements, ...group }: IAutoMovieStagingGroup,
  spec: IAutoMovieStagingPhasePose,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  path: AutoMovieGeometryRigReadingOperations.ReadingPath,
): IAutoMovieStagingGroup {
  const before: number = report.errors.length;
  const child: IAutoMovieStagingStatement | undefined = statements.find(
    (one: IAutoMovieStagingStatement): boolean => one.type === "group" && one.id === spec.into,
  );
  if (child === undefined || child.type !== "group") {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "reference",
      segments: [...path, "into"],
      value: spec.into,
      expected: "A child group",
      reason: "The phasePose has no child group to hold its lowered base.",
      fix: "Name a child group of this statement.",
    });
  }
  AutoMovieGeometryRigReadingOperations.checkNumber(
    report,
    [...path, "repeat", "count"],
    spec.repeat.count,
    { least: 1, whole: true },
  );
  if (typeof spec.duration === "number") {
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...path, "duration"],
      spec.duration,
      { above: 0, unit: "s" },
    );
  }
  if (typeof spec.pelvisRollLimitDeg === "number") {
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...path, "pelvisRollLimitDeg"],
      spec.pelvisRollLimitDeg,
      { least: 0, unit: "deg" },
    );
  }
  if (typeof spec.blendIn === "number") {
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...path, "blendIn"],
      spec.blendIn,
      { least: 0, unit: "s" },
    );
  }
  if (typeof spec.blendOut === "number") {
    AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...path, "blendOut"],
      spec.blendOut,
      { least: 0, unit: "s" },
    );
  }
  if (spec.repeat.cycle.length === 0) {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "missing",
      segments: [...path, "repeat", "cycle"],
      expected: "At least one cycle beat",
      reason: "The phasePose repeat cycle is empty.",
      fix: "Provide at least one beat in repeat.cycle.",
    });
  }
  const chains: readonly IAutoMovieStagingPhasePose.IChain[] = spec.chains ?? [];
  for (let i: number = 0; i < chains.length; ++i) {
    if (chains[i]!.sites.length === 0) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "missing",
        segments: [...path, "chains", i, "sites"],
        expected: "At least one site id",
        reason: `Chain "${chains[i]!.upper}" declares no sites.`,
        fix: "List at least one site id on the chain.",
      });
    }
  }
  if (report.errors.length > before) return { ...group, statements };

  // Build ordered beat schedule: repeat.count beats plus optional settle.
  interface IScheduledBeat {
    readonly beat: IAutoMovieStagingPhasePose.IBeat;
    readonly suffix: string;
    readonly beatPath: AutoMovieGeometryRigReadingOperations.ReadingPath;
  }
  const scheduled: IScheduledBeat[] = [];
  const count: number = spec.repeat.count;
  const singleUnsuffixed: boolean = count === 1 && spec.settle === undefined;
  for (let i: number = 0; i < count; ++i) {
    let beat: IAutoMovieStagingPhasePose.IBeat;
    let beatPath: AutoMovieGeometryRigReadingOperations.ReadingPath;
    if (count > 1 && i === 0 && spec.repeat.first !== undefined) {
      beat = spec.repeat.first;
      beatPath = [...path, "repeat", "first"];
    } else if (count > 1 && i === count - 1 && spec.repeat.last !== undefined && spec.repeat.last.length > 0) {
      const idx: number = i % spec.repeat.last.length;
      beat = spec.repeat.last[idx]!;
      beatPath = [...path, "repeat", "last", idx];
    } else {
      const idx: number = i % spec.repeat.cycle.length;
      beat = spec.repeat.cycle[idx]!;
      beatPath = [...path, "repeat", "cycle", idx];
    }
    scheduled.push({ beat, suffix: singleUnsuffixed ? "" : String(i + 1), beatPath });
  }
  if (spec.settle !== undefined) {
    scheduled.push({ beat: spec.settle, suffix: "", beatPath: [...path, "settle"] });
  }

  // Validate beat weights, advances and key phases.
  for (let b: number = 0; b < scheduled.length; ++b) {
    const { beat, beatPath } = scheduled[b]!;
    if (typeof beat.weight === "number") {
      AutoMovieGeometryRigReadingOperations.checkNumber(
        report,
        [...beatPath, "weight"],
        beat.weight,
        { above: 0 },
      );
    }
    if (typeof beat.advance === "number") {
      AutoMovieGeometryRigReadingOperations.checkNumber(
        report,
        [...beatPath, "advance"],
        beat.advance,
        { least: 0 },
      );
    }
    let prevPhase: number = 0;
    for (let k: number = 0; k < beat.keys.length; ++k) {
      const key = beat.keys[k]!;
      if (typeof key.phase === "number") {
        AutoMovieGeometryRigReadingOperations.checkNumber(
          report,
          [...beatPath, "keys", k, "phase"],
          key.phase,
          { above: prevPhase, most: 1 },
        );
        prevPhase = key.phase;
      }
      if (key.aims !== undefined) {
        for (let a: number = 0; a < key.aims.length; ++a) {
          const aim = key.aims[a]!;
          if (typeof aim.weight === "number") {
            AutoMovieGeometryRigReadingOperations.checkNumber(
              report,
              [...beatPath, "keys", k, "aims", a, "weight"],
              aim.weight,
              { least: 0, most: 1 },
            );
          }
        }
      }
    }
    const lastKey = beat.keys[beat.keys.length - 1]!;
    if (typeof lastKey.phase === "number" && lastKey.phase !== 1) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range",
        segments: [...beatPath, "keys", beat.keys.length - 1, "phase"],
        value: lastKey.phase,
        expected: "1",
        reason: `The final key of a phasePose beat must have phase 1, got ${lastKey.phase}.`,
        fix: "Set the final key phase to 1.",
      });
    }
  }
  if (report.errors.length > before) return { ...group, statements };

  const location: Pick<IAutoMovieStagingGroup, "location"> = group.location === undefined
    ? {}
    : { location: group.location };
  const { label } = group;
  const own: string = label === undefined ? "" : `@${label}/`;
  const outward: string = child!.type === "group" && child!.label === label
    ? `${own}../`
    : own;
  const beginInParent: IAutoMovieInstantNamed = { type: "instant", id: own + spec.from };
  const beginInChild: IAutoMovieInstantNamed = { type: "instant", id: outward + spec.from };
  const endInChild: IAutoMovieInstantNamed = { type: "instant", id: outward + spec.end };

  // Compute total weight and total advance (numerically when plain numbers, symbolically otherwise).
  const allNumericWeights: boolean =
    typeof spec.duration === "number" &&
    scheduled.every(({ beat }) => typeof beat.weight === "number");
  const totalWeightNum: number = allNumericWeights
    ? scheduled.reduce((acc, { beat }) => acc + (beat.weight as number), 0)
    : 0;
  const totalWeightExpr: IAutoMovieStagingNumber = allNumericWeights
    ? totalWeightNum
    : sumAll(scheduled.map(({ beat }) => beat.weight));

  const hasTravel: boolean = spec.travel !== undefined;
  const allNumericAdvance: boolean =
    !hasTravel ||
    (typeof spec.travel === "number" &&
      scheduled.every(({ beat }) => beat.advance === undefined || typeof beat.advance === "number"));
  const totalAdvanceNum: number = hasTravel && allNumericAdvance
    ? scheduled.reduce((acc, { beat }) => acc + ((beat.advance as number | undefined) ?? 0), 0)
    : 0;
  const advanceTerms: IAutoMovieStagingNumber[] = hasTravel
    ? scheduled.flatMap(({ beat }) => (beat.advance === undefined ? [] : [beat.advance]))
    : [];
  const advanceUnit: IAutoMovieStagingNumber = !hasTravel
    ? 0
    : allNumericAdvance
      ? (totalAdvanceNum > 0 ? (spec.travel as number) / totalAdvanceNum : 0)
      : advanceTerms.length === 0
        ? 0
        : divideBy(spec.travel!, sumAll(advanceTerms));

  const hasElevation: boolean = scheduled.some(({ beat }) => beat.elevation !== undefined);
  const allNumericElevation: boolean =
    !hasElevation ||
    scheduled.every(({ beat }) => beat.elevation === undefined || typeof beat.elevation === "number");

  const emittedInstants: IAutoMovieStagingStatement[] = [];
  const loweredKeys: IAutoMovieStagingPhasePose.ILoweredKey[] = [];
  let prevInstantInParent: IAutoMovieInstantNamed = beginInParent;
  let cumStationNum: number = 0;
  const cumAdvances: IAutoMovieStagingNumber[] = [];
  let cumElevationNum: number = 0;
  const cumElevations: IAutoMovieStagingNumber[] = [];
  let writesRoot: boolean = false;

  for (let b: number = 0; b < scheduled.length; ++b) {
    const { beat, suffix } = scheduled[b]!;
    const beatDuration: IAutoMovieStagingNumber = allNumericWeights
      ? (spec.duration as number) * ((beat.weight as number) / totalWeightNum)
      : scaleRatio(spec.duration, beat.weight, totalWeightExpr);
    const stationStart: IAutoMovieStagingNumber = !hasTravel
      ? 0
      : allNumericAdvance
        ? cumStationNum
        : cumAdvances.length === 0
          ? 0
          : multiplyNums(sumAll(cumAdvances), advanceUnit);
    const elevationStart: IAutoMovieStagingNumber | undefined = !hasElevation
      ? undefined
      : allNumericElevation
        ? (cumElevationNum !== 0 ? cumElevationNum : undefined)
        : cumElevations.length === 0
          ? undefined
          : sumAll(cumElevations);
    const elevationDelta: IAutoMovieStagingNumber | undefined =
      beat.elevation !== undefined && beat.elevation !== 0 ? beat.elevation : undefined;

    let prevPhase: IAutoMovieStagingNumber = 0;
    for (let k: number = 0; k < beat.keys.length; ++k) {
      const key = beat.keys[k]!;
      const momentName: string = `${key.name}${suffix}`;
      const deltaPhase: IAutoMovieStagingNumber =
        typeof key.phase === "number" && typeof prevPhase === "number"
          ? key.phase - prevPhase
          : diffNums(key.phase, prevPhase);
      const dt: IAutoMovieStagingNumber =
        typeof beatDuration === "number" && typeof deltaPhase === "number"
          ? beatDuration * deltaPhase
          : multiplyNums(beatDuration, deltaPhase);
      emittedInstants.push({
        type: "instant",
        id: momentName,
        ...location,
        bounds: [{ after: prevInstantInParent, least: dt, most: dt }],
      });
      prevInstantInParent = { type: "instant", id: own + momentName };
      prevPhase = key.phase;
      if (key.root !== undefined) writesRoot = true;
      loweredKeys.push({
        name: momentName,
        at: { type: "instant", id: outward + momentName },
        beatDuration,
        stationStart,
        advanceUnit,
        ...(elevationStart !== undefined ? { elevationStart } : {}),
        ...(elevationDelta !== undefined ? { elevationDelta } : {}),
        ...(key.root !== undefined ? { root: key.root } : {}),
        ...(key.channels !== undefined ? { channels: key.channels } : {}),
        ...(key.targets !== undefined ? { targets: key.targets } : {}),
        ...(key.aims !== undefined ? { aims: key.aims } : {}),
      });
    }
    if (hasTravel && beat.advance !== undefined) {
      if (allNumericAdvance && typeof advanceUnit === "number") {
        cumStationNum += (beat.advance as number) * advanceUnit;
      } else {
        cumAdvances.push(beat.advance);
      }
    }
    if (hasElevation && beat.elevation !== undefined) {
      if (allNumericElevation) {
        cumElevationNum += beat.elevation as number;
      } else {
        cumElevations.push(beat.elevation);
      }
    }
  }

  emittedInstants.push({
    type: "instant",
    id: spec.end,
    ...location,
    bounds: [{ after: prevInstantInParent, least: 0, most: 0 }],
  });

  const loweredBase: IAutoMovieStagingBase = {
    type: "base",
    id: "phasePose",
    ...location,
    body: spec.body,
    during: { type: "interval", from: beginInChild, to: endInChild },
    keys: [],
    pace: { type: "keyed" },
    phasePose: {
      ...(spec.support !== undefined ? { support: spec.support } : {}),
      ...(spec.pelvisRollLimitDeg !== undefined ? { pelvisRollLimitDeg: spec.pelvisRollLimitDeg } : {}),
      ...(spec.blendIn !== undefined ? { blendIn: spec.blendIn } : {}),
      ...(spec.blendOut !== undefined ? { blendOut: spec.blendOut } : {}),
      chains,
      keys: loweredKeys,
      writesRoot,
    },
  };

  return {
    ...group,
    statements: statements.flatMap(
      (one: IAutoMovieStagingStatement): readonly IAutoMovieStagingStatement[] =>
        one.type === "group" && one.id === spec.into
          ? [...emittedInstants, { ...one, statements: [...one.statements, loweredBase] }]
          : [one],
    ),
  };
}

function sumAll(terms: readonly IAutoMovieStagingNumber[]): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return { type: "sum", terms: terms.map((value) => ({ value })) };
}

function diffNums(
  a: IAutoMovieStagingNumber,
  b: IAutoMovieStagingNumber,
): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return { type: "sum", terms: [{ value: a }, { value: b, factor: -1 }] };
}

function multiplyNums(
  a: IAutoMovieStagingNumber,
  b: IAutoMovieStagingNumber,
): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return { type: "sum", terms: [{ value: a, factor: b }] };
}

function divideBy(
  numerator: IAutoMovieStagingNumber,
  denominator: IAutoMovieStagingNumber,
): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return {
    type: "sum",
    terms: [{ value: numerator }],
    by: [{ terms: [{ value: denominator }], power: -1 }],
  };
}

function scaleRatio(
  total: IAutoMovieStagingNumber,
  weight: IAutoMovieStagingNumber,
  totalWeight: IAutoMovieStagingNumber,
): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
  return {
    type: "sum",
    terms: [{ value: total, factor: weight }],
    by: [{ terms: [{ value: totalWeight }], power: -1 }],
  };
}
