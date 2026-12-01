import {
  AutoMovieEngineConstructionViews,
  AutoMovieEngineIllinois,
  AutoMovieEngineLoftSectionNative,
  AutoMovieEngineLoftViewRead,
  AutoMovieEngineLoftViewSource,
  AutoMovieEngineSolidVector,
  AutoMovieEngineViewAxis,
  AutoMovieEngineViewOutline,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionView,
  IAutoMovieHumanGlutealCut,
  IAutoMovieHumanGlutealParent,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieResultFailure,
  IAutoMovieRootSearch,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanGlutealCut } from "./AutoMovieHumanGlutealCut";

/** Source-native parent chords for a gluteal footprint; no emitted skin is read. */
export namespace AutoMovieHumanGlutealParent {
  /**
   * Read original cut points and their actual physical station/phase once for
   * the tape and its support provenance.
   */
  export function levelCutRecords(
    part: IAutoMovieViewPart,
    y: number,
    count: number,
  ): IAutoMovieResult<IAutoMovieHumanGlutealCut.IPoint[]> {
    return AutoMovieHumanGlutealCut.records(part, y, count);
  }

  /**
   * Read a named world-height cut of the identical original parent field, in
   * calibration-mm X/Z.
   */
  export function levelCut(
    part: IAutoMovieViewPart,
    y: number,
    count: number,
  ): IAutoMovieHumanGlutealParent.LevelCutResult {
    return AutoMovieHumanGlutealCut.create(part, y, count);
  }

  /** Read one actual trunk without inventing an unrelated leg parent. */
  export function trunkOnly(
    part: IAutoMovieViewPart,
  ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent> {
    const prepared: IAutoMovieResult<Field> = prepare(part);
    if (!prepared.success) return prepared;
    const field: Field = prepared.value;
    return {
      success: true,
      value: {
        parts: [part],
        sources: [field],
        chord(
          y: number,
          z: number,
        ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> {
          return trunkChord(field, y, z);
        },
      },
    };
  }

  /**
   * Prepare the actual trunk and same leg once; values and jets remain separate
   * capabilities.
   */
  export function create(
    trunk: IAutoMovieViewPart,
    leg: IAutoMovieHumanGlutealParent.ICreateLeg,
  ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent> {
    const upperResult: IAutoMovieResult<Field> = prepare(trunk);
    if (!upperResult.success) return upperResult;
    const lowerResult: IAutoMovieResult<Field> = prepare(leg.part);
    if (!lowerResult.success) return lowerResult;
    const upper: Field = upperResult.value;
    const lower: Field = lowerResult.value;
    const readerResult: IAutoMovieResult<ChordReader> = legReader(lower, leg.view);
    if (!readerResult.success) return readerResult;
    const lowerReader: ChordReader = readerResult.value;
    return {
      success: true,
      value: {
        parts: [trunk, leg.part],
        sources: [upper, lower],
        chord(
          y: number,
          z: number,
        ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> {
          const a: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> =
            trunkChord(upper, y, z);
          if (!a.success) return a;
          const b: IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> =
            lowerReader(y, z);
          if (!b.success) return b;
          return { success: true, value: unite([...a.value, ...b.value]) };
        },
      },
    };
  }
}

/*
 * Existing scalar meeting accuracy, in calibration millimetres.
 */
const TOLERANCE: number = 1e-9;

/*
 * Bounded discovery subdivisions; absence of a bracket is not an absence proof.
 */
const BRACKETS: number = 16;

/*
 * Retain the full original source, refusing unavailable direct fullness
 * explicitly.
 */
function prepare(part: IAutoMovieViewPart): IAutoMovieResult<Field> {
  const result: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (result === null)
    return fail(`${part.name}: gluteal contact needs the actual prepared direct-fullness source.`);
  if (result.source === null)
    return fail(`${part.name}: ${JSON.stringify(result.diagnostics)}`);
  return { success: true, value: { part, source: result.source } };
}

/*
 * Read the actual level trunk's value-only native point, retaining its local
 * values in an explicit rejection.
 */
function trunkChord(
  field: Field,
  y: number,
  z: number,
): IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> {
  const [first, last]: readonly [number, number] = field.source.domain;
  if (y < first || y > last) return { success: true, value: [] };
  const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
    field.part.axis.at(y);
  if (
    Math.abs(frame.origin[1] - y) > TOLERANCE ||
    frame.u.some(
      (value: number, axis: number): boolean => value !== [1, 0, 0][axis],
    ) ||
    frame.v.some(
      (value: number, axis: number): boolean => value !== [0, 0, 1][axis],
    )
  )
    return fail(`${field.part.name}: contact needs its actual level +X/+Z frame.`);
  const valuesResult: ReturnType<typeof AutoMovieEngineLoftViewRead.values> =
    AutoMovieEngineLoftViewRead.values(field.source, y);
  if (!valuesResult.success) return valuesResult;
  const values: typeof valuesResult.value = valuesResult.value;
  const across: number = z - frame.origin[2];
  if (values.extents.every((value: number): boolean => value === 0))
    return {
      success: true,
      value:
        Math.abs(across) <= TOLERANCE
          ? [
              {
                back: boundary(field, frame.origin[0], y, 0),
                front: boundary(field, frame.origin[0], y, 0),
              },
            ]
          : [],
    };
  if (across > values.extents[1]! || across < -values.extents[3]!)
    return { success: true, value: [] };
  try {
    const read: ReturnType<typeof AutoMovieEngineLoftSectionNative.point> =
      AutoMovieEngineLoftSectionNative.point(values);
    function at(
      a: number,
      b: number,
    ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IBoundary> {
      const phase: number | null = AutoMovieEngineIllinois.root(
        (phi: number): number => read(phi)[1] - across,
        a,
        b,
        TOLERANCE,
        100,
      );
      if (phase === null || Math.abs(read(phase)[1] - across) > TOLERANCE)
        return fail(`${field.part.name}: no admitted local AP chord root.`);
      return {
        success: true,
        value: boundary(field, frame.origin[0] + read(phase)[0], y, phase),
      };
    }
    const back: IAutoMovieResult<IAutoMovieHumanGlutealParent.IBoundary> = at(
      Math.PI / 2,
      (3 * Math.PI) / 2,
    );
    if (!back.success) return back;
    const front: IAutoMovieResult<IAutoMovieHumanGlutealParent.IBoundary> = at(
      -Math.PI / 2,
      Math.PI / 2,
    );
    if (!front.success) return front;
    return { success: true, value: [{ back: back.value, front: front.value }] };
  } catch (error: unknown) {
    return fail(
      `${field.part.name}: local AP chord at world Y/Z [${y}, ${z}] mm, source station ${y} mm, extents [${values.extents.join(", ")}] mm, shoulders [${values.shoulders.join(", ")}]: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/*
 * Prepare the actual proximal path; an AP query changes station as well as
 * phase.
 */
function legReader(
  field: Field,
  view: IAutoMovieConstructionView,
): IAutoMovieResult<ChordReader> {
  if (view.axis.type !== "jointed")
    return fail(
      `${field.part.name}: gluteal contact needs the actual jointed leg declaration.`,
    );
  const centres: Vec3[] = view.axis.centres.map(
    AutoMovieEngineConstructionViews.point,
  );
  const runsResult: ReturnType<typeof AutoMovieEngineViewAxis.runs> =
    AutoMovieEngineViewAxis.runs(
      centres,
      view.axis.halves.map(
        (value: number): number =>
          value * AutoMovieEngineConstructionViews.SCALE,
      ),
    );
  if (!runsResult.success) return runsResult;
  const runs: typeof runsResult.value = runsResult.value;
  if (runs[1] === undefined || centres[2] === undefined)
    return fail(`${field.part.name}: no actual proximal femur path.`);
  const domain: [number, number] = [
    field.source.domain[0],
    Math.min(field.source.domain[1], runs[1].end),
  ];
  const boundsResult: IAutoMovieResult<[number, number]> = apBounds(
    field,
    domain,
    centres.slice(0, 3),
  );
  if (!boundsResult.success) return boundsResult;
  const bounds: [number, number] = boundsResult.value;
  function chords(
    y: number,
    z: number,
  ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]> {
    const cache: Map<number, IAutoMovieResult<Reading | null>> = new Map();
    function evaluate(x: number): IAutoMovieResult<Reading | null> {
      const cached: IAutoMovieResult<Reading | null> | undefined = cache.get(x);
      if (cached !== undefined) return cached;
      const value: IAutoMovieResult<Reading | null> = radial(
        field,
        [x, y, z],
        domain,
      );
      cache.set(x, value);
      return value;
    }
    const starts: number[] = Array.from(
      { length: BRACKETS + 1 },
      (_: unknown, i: number): number =>
        bounds[0] + ((bounds[1] - bounds[0]) * i) / BRACKETS,
    );
    const readings: IBracketReading[] = [];
    for (const x of starts) {
      const value: IAutoMovieResult<Reading | null> = evaluate(x);
      if (!value.success) return value;
      readings.push({ x, value: value.value });
    }
    const intersections: IAutoMovieHumanGlutealParent.IBoundary[] = [];
    for (let i: number = 1; i < readings.length; i++) {
      const a: IBracketReading = readings[i - 1]!;
      const b: IBracketReading = readings[i]!;
      if (
        a.value === null ||
        b.value === null ||
        a.value.residual * b.value.residual > 0
      )
        continue;
      // A failed or empty reading has no residual and stops the root search.
      const found: IAutoMovieRootSearch = AutoMovieEngineIllinois.search(
        (x: number): number | null => {
          const at: IAutoMovieResult<Reading | null> = evaluate(x);
          return at.success && at.value !== null ? at.value.residual : null;
        },
        a.x,
        b.x,
        TOLERANCE,
        100,
      );
      if (!found.success && found.type === "evaluation")
        return fail(
          `${field.part.name}: AP contact has no admitted source residual.`,
        );
      if (!found.success)
        return fail(`${field.part.name}: AP contact root did not converge.`);
      const root: number = found.value;
      const at: IAutoMovieResult<Reading | null> = evaluate(root);
      if (
        !at.success ||
        at.value === null ||
        Math.abs(at.value.residual) > TOLERANCE
      )
        return fail(
          `${field.part.name}: AP contact has no admitted source residual.`,
        );
      if (
        !intersections.some(
          (old: IAutoMovieHumanGlutealParent.IBoundary): boolean =>
            Math.abs(old.x - root) <= TOLERANCE,
        )
      )
        intersections.push(
          boundary(field, root, at.value.station, at.value.phase),
        );
    }
    if (intersections.length === 0)
      return fail(
        `${field.part.name}: bounded AP search has no admitted contact bracket; absence is not established.`,
      );
    if (intersections.length % 2 !== 0)
      return fail(
        `${field.part.name}: AP contact leaves its proximal source domain or has an unresolved tangency.`,
      );
    const out: IAutoMovieHumanGlutealParent.IChord[] = [];
    for (let i: number = 0; i < intersections.length; i += 2)
      out.push({ back: intersections[i]!, front: intersections[i + 1]! });
    return { success: true, value: out };
  }
  return { success: true, value: chords };
}

/*
 * Intersect a world point's normal plane with the original proximal path;
 * null when the plane misses the path domain.
 */
function radial(
  field: Field,
  point: Vec3,
  domain: [number, number],
): IAutoMovieResult<Reading | null> {
  function plane(station: number): number {
    const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
      field.part.axis.at(station);
    return AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(point, frame.origin),
      AutoMovieEngineViewAxis.normal(frame),
    );
  }
  const a: number = plane(domain[0]);
  const b: number = plane(domain[1]);
  if (Math.abs(a) === Infinity || Math.abs(b) === Infinity)
    return fail(`${field.part.name}: overflowed original path projection.`);
  if (a * b > 0) return { success: true, value: null };
  const station: number | null = AutoMovieEngineIllinois.root(
    plane,
    domain[0],
    domain[1],
    TOLERANCE,
    100,
  );
  if (station === null || Math.abs(plane(station)) > TOLERANCE)
    return fail(
      `${field.part.name}: no admitted original source-plane projection.`,
    );
  const frame: ReturnType<IAutoMovieViewPart["axis"]["at"]> =
    field.part.axis.at(station);
  const delta: Vec3 = AutoMovieEngineSolidVector.sub(point, frame.origin);
  const u: number = AutoMovieEngineSolidVector.dot(delta, frame.u);
  const v: number = AutoMovieEngineSolidVector.dot(delta, frame.v);
  const phase: number = Math.atan2(v, u);
  const valuesResult: ReturnType<typeof AutoMovieEngineLoftViewRead.values> =
    AutoMovieEngineLoftViewRead.values(field.source, station);
  if (!valuesResult.success) return valuesResult;
  const values: typeof valuesResult.value = valuesResult.value;
  if (values.extents.every((value: number): boolean => value === 0))
    return {
      success: true,
      value: { residual: Math.hypot(u, v), station, phase },
    };
  try {
    const local: [number, number] =
      AutoMovieEngineLoftSectionNative.point(values)(phase);
    return {
      success: true,
      value: {
        residual: Math.hypot(u, v) - Math.hypot(...local),
        station,
        phase,
      },
    };
  } catch (error: unknown) {
    return fail(
      `${field.part.name}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/*
 * Conservative original-source box used only to bracket the local implicit
 * residual.
 */
function apBounds(
  field: Field,
  domain: [number, number],
  centres: Vec3[],
): IAutoMovieResult<[number, number]> {
  let radius: number = 0;
  for (const outline of field.source.extents) {
    const stations: number[] = [
      domain[0],
      domain[1],
      ...outline.knots.map((k: IAutoMovieViewPart.IKnot): number => k.station),
      ...AutoMovieEngineViewOutline.criticalStations(outline),
    ].filter((s: number): boolean => s >= domain[0] && s <= domain[1]);
    for (const station of stations) {
      const valueResult: ReturnType<typeof AutoMovieEngineViewOutline.value> =
        AutoMovieEngineViewOutline.value(outline, station);
      if (!valueResult.success) return valueResult;
      radius = Math.max(radius, Math.abs(valueResult.value));
    }
  }
  const reach: number = Math.SQRT2 * radius;
  return {
    success: true,
    value: [
      Math.min(...centres.map((p: Vec3): number => p[0])) - reach,
      Math.max(...centres.map((p: Vec3): number => p[0])) + reach,
    ],
  };
}

/*
 * A failed contact read with its reason.
 */
function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}

/*
 * A source-owned endpoint; no scalar jet is invented by the contact solve.
 */
function boundary(
  field: Field,
  x: number,
  station: number,
  phase: number,
): IAutoMovieHumanGlutealParent.IBoundary {
  return { x, owner: field.part.name, station, phase };
}

/*
 * Union only local occupied AP intervals, retaining each actual outer owner.
 */
function unite(
  chords: IAutoMovieHumanGlutealParent.IChord[],
): IAutoMovieHumanGlutealParent.IChord[] {
  const sorted: IAutoMovieHumanGlutealParent.IChord[] = [...chords].sort(
    (
      a: IAutoMovieHumanGlutealParent.IChord,
      b: IAutoMovieHumanGlutealParent.IChord,
    ): number => a.back.x - b.back.x,
  );
  const out: IAutoMovieHumanGlutealParent.IChord[] = [];
  for (const chord of sorted) {
    const last: IAutoMovieHumanGlutealParent.IChord | undefined = out.at(-1);
    if (last === undefined || chord.back.x > last.front.x + TOLERANCE)
      out.push({ ...chord });
    else if (chord.front.x > last.front.x) last.front = chord.front;
  }
  return out;
}

/*
 * A calibration-mm point or dimensionless direction.
 */
type Vec3 = AutoMovieVector3Tuple;

/*
 * One admitted original source, before lofting or Boolean assembly.
 */
interface Field {
  /*
   * Identical original production part, including its actual frame owner.
   */
  part: IAutoMovieViewPart;
  /*
   * Prepared original scalar/fullness/cap owner.
   */
  source: IAutoMovieLoftViewSource.ISource;
}

/*
 * Value-only radial residual in the actual source plane, without a closest
 * surface foot.
 */
interface Reading {
  /*
   * Query distance minus the actual whole-section radius, mm.
   */
  residual: number;
  /*
   * Actual source-plane station, mm.
   */
  station: number;
  /*
   * Original local polar phase, radians.
   */
  phase: number;
}

/*
 * One parent contact query at a world Y/Z.
 */
type ChordReader = (
  y: number,
  z: number,
) => IAutoMovieResult<IAutoMovieHumanGlutealParent.IChord[]>;

/*
 * One AP bracket start with its reading, or null where the plane misses.
 */
interface IBracketReading {
  x: number;
  value: Reading | null;
}
