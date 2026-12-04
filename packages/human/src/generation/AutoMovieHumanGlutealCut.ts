import {
  AutoMovieEngineConstruction,
  AutoMovieEngineIllinois,
  AutoMovieEngineLoftSectionNative,
  AutoMovieEngineLoftViewRead,
  AutoMovieEngineLoftViewSource,
  AutoMovieEngineSolidVector,
  AutoMovieEngineViewOutline,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanGlutealCut,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieResultFailure,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

/** Original horizontal cuts of the same leg field consumed by the pelvis. */
export namespace AutoMovieHumanGlutealCut {
  /**
   * Preserve the existing point-only consumer without preparing another field
   * or solving another cut.
   */
  export function create(
    part: IAutoMovieViewPart,
    y: number,
    count: number,
  ): IAutoMovieHumanGlutealCut.CreateResult {
    const cut: IAutoMovieResult<IAutoMovieHumanGlutealCut.IPoint[]> = records(
      part,
      y,
      count,
    );
    if (!cut.success) return cut;
    return {
      success: true,
      value: cut.value.map(
        (record: IAutoMovieHumanGlutealCut.IPoint): [number, number] =>
          record.point,
      ),
    };
  }

  /**
   * Read one regular world-Y cut with its actual X/Z and source chart.
   * Named/critical/cap partitions and bounded discovery retain explicit
   * missing, multiple and tangent cases. These sampled points certify neither a
   * whole continuous cut nor a final blended-skin tape. Missing physical
   * derivatives remain unavailable when transversality must be checked.
   * Discovery reads only the identical native point; the accepted crossing
   * still requires the original WorldJet and its unchanged transversality
   * test.
   */
  export function records(
    part: IAutoMovieViewPart,
    y: number,
    count: number,
  ): IAutoMovieResult<IAutoMovieHumanGlutealCut.IPoint[]> {
    if (count < 4)
      return fail(`${part.name}: level cut needs at least four phases.`);
    try {
      const prepared: IAutoMovieLoftViewSource.IResult | null =
        AutoMovieEngineLoftViewSource.create(part);
      if (prepared === null || prepared.source === null)
        return fail(`${part.name}: level cut needs its admitted direct-fullness original: ${JSON.stringify(prepared?.diagnostics ?? [])}`);
      const source: IAutoMovieLoftViewSource.ISource = prepared.source;
      const partitionResult: IAutoMovieResult<number[]> = stations(
        part,
        source,
      );
      if (!partitionResult.success) return partitionResult;
      const partitions: number[] = partitionResult.value;
      const cache: Map<number, IAutoMovieResult<Station>> = new Map();
      function at(s: number, phi: number): IAutoMovieResult<Reading> {
        let cached: IAutoMovieResult<Station> | undefined = cache.get(s);
        if (cached === undefined) {
          const values: ReturnType<typeof AutoMovieEngineLoftViewRead.values> =
            AutoMovieEngineLoftViewRead.values(source, s);
          cached = !values.success
            ? values
            : {
                success: true,
                value: {
                  frame: part.axis.at(s),
                  point: values.value.extents.every(
                    (value: number): boolean => value === 0,
                  )
                    ? null
                    : AutoMovieEngineLoftSectionNative.point(values.value),
                },
              };
          cache.set(s, cached);
        }
        if (!cached.success) return cached;
        const station: Station = cached.value;
        if (station.point === null)
          return {
            success: true,
            value: { point: [...station.frame.origin], collapsed: true },
          };
        const local: [number, number] = station.point(phi);
        return {
          success: true,
          value: {
            point: AutoMovieEngineSolidVector.add(
              station.frame.origin,
              AutoMovieEngineSolidVector.add(
                AutoMovieEngineSolidVector.scale(station.frame.u, local[0]),
                AutoMovieEngineSolidVector.scale(station.frame.v, local[1]),
              ),
            ),
            collapsed: false,
          },
        };
      }
      const points: IAutoMovieHumanGlutealCut.IPoint[] = [];
      for (let k: number = 0; k < count; k++) {
        const phi: number = (2 * Math.PI * k) / count;
        const roots: number[] = [];
        let prior: IRecordsPrior | undefined;
        for (const s of partitions) {
          const reading: IAutoMovieResult<Reading> = at(s, phi);
          if (!reading.success) return fail(`${part.name}: ${reading.reason}`);
          const value: Reading = reading.value;
          if (!value.point.every((value: number): boolean => Math.abs(value) !== Infinity))
            return fail(`${part.name}: overflowed original cut point at phase ${phi}.`);
          const residual: number = value.point[1] - y;
          if (Math.abs(residual) === Infinity)
            return fail(`${part.name}: overflowed original height at phase ${phi}.`);
          if (Math.abs(residual) <= TOLERANCE) roots.push(s);
          if (
            prior !== undefined &&
            Math.abs(prior.residual) > TOLERANCE &&
            Math.abs(residual) > TOLERANCE &&
            prior.residual * residual < 0
          ) {
            const root: number | null = AutoMovieEngineIllinois.root(
              (q: number): number => {
                const read: IAutoMovieResult<Reading> = at(q, phi);
                if (!read.success) throw new Error(read.reason);
                return read.value.point[1] - y;
              },
              prior.station,
              s,
              TOLERANCE,
              100,
            );
            if (root === null)
              return fail(`${part.name}: level cut did not converge at phase ${phi}.`);
            roots.push(root);
          }
          prior = { station: s, residual };
        }
        if (roots.length !== 1)
          return fail(`${part.name}: level cut has ${roots.length} discovered crossings at phase ${phi}; one regular bracket is required and bounded absence is not a geometric absence proof.`);
        const s: number = roots[0]!;
        const readResult: IAutoMovieResult<Reading> = at(s, phi);
        if (!readResult.success)
          return fail(`${part.name}: ${readResult.reason}`);
        const read: Reading = readResult.value;
        if (read.collapsed)
          return fail(`${part.name}: the level cut collapses to its actual axis point at phase ${phi}.`);
        if (Math.abs(read.point[1] - y) > TOLERANCE)
          return fail(`${part.name}: level cut has no admitted height residual.`);
        const result: ReturnType<typeof AutoMovieEngineConstruction.loftViewWorldJet> =
          AutoMovieEngineConstruction.loftViewWorldJet(
            source,
            part.axis,
            s,
            phi,
          );
        if (!result.success)
          return fail(`${part.name}: level cut transversality is unavailable: ${result.reason}`);
        const jet: typeof result.value = result.value;
        if (
          AutoMovieEngineSolidVector.norm(
            AutoMovieEngineSolidVector.sub(jet.p, read.point),
          ) > TOLERANCE
        )
          return fail(`${part.name}: original value and physical jet do not share the cut point.`);
        if (
          Math.abs(jet.u[1]) <=
          64 * Number.EPSILON * Math.max(1, Math.hypot(...jet.u))
        )
          return fail(`${part.name}: the source is tangent to the height plane at phase ${phi}.`);
        points.push({
          point: [read.point[0], read.point[2]],
          station: s,
          phase: phi,
        });
      }
      return { success: true, value: points };
    } catch (error: unknown) {
      return fail(
        `${part.name}: original level cut: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  interface IRecordsPrior {
    station: number;
    residual: number;
  }
}

/*
 * Numerical world-height meeting budget, calibration millimetres.
 */
const TOLERANCE: number = 1e-9;

/*
 * Discovery subdivisions of each actual source partition, not a crossing
 * certificate.
 */
const SUBDIVISIONS: number = 8;

/*
 * Reuse actual source partitions for discovery; no new shape or frame is
 * fitted.
 */
function stations(
  part: IAutoMovieViewPart,
  source: IAutoMovieLoftViewSource.ISource,
): IAutoMovieResult<number[]> {
  const full: IAutoMovieViewOutline.IOutline[] =
    source.fullness.kind === "top"
      ? [...source.fullness.shoulders]
      : [source.fullness.owner, ...(source.fullness.departures ?? [])];
  const candidates: number[] = [
    ...source.domain,
    ...part.stations,
    ...[...source.extents, ...full].flatMap(
      (outline: IAutoMovieViewOutline.IOutline): number[] => [
        ...outline.knots.map(
          (knot: IAutoMovieViewPart.IKnot): number => knot.station,
        ),
        ...AutoMovieEngineViewOutline.criticalStations(outline),
      ],
    ),
    ...source.caps.flatMap(
      (cap: IAutoMovieLoftViewSource.ISource["caps"][number]): number[] =>
        cap.near === null ? [cap.pole] : [cap.pole, cap.near],
    ),
  ];
  if (!candidates.every((value: number): boolean => Math.abs(value) !== Infinity))
    return fail(`${part.name}: level cut has an overflowed source partition.`);
  const anchors: number[] = [
    ...new Set(
      candidates.filter(
        (s: number): boolean => s >= source.domain[0] && s <= source.domain[1],
      ),
    ),
  ].sort((a: number, b: number): number => a - b);
  return { success: true, value: [
    ...new Set(
      anchors.flatMap((s: number, i: number): number[] =>
        i + 1 === anchors.length
          ? [s]
          : Array.from(
              { length: SUBDIVISIONS },
              (_: unknown, k: number): number =>
                s + ((anchors[i + 1]! - s) * k) / SUBDIVISIONS,
            ),
      ),
    ),
  ].sort((a: number, b: number): number => a - b) };
}

/*
 * A failed cut read with its reason.
 */
function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}

/*
 * A station's immutable original section and its actual world plane.
 */
interface Station {
  /*
   * Actual axis frame in calibration millimetres.
   */
  frame: ReturnType<IAutoMovieViewPart["axis"]["at"]>;
  /*
   * Null is the actual collapsed axis point, not a regular section.
   */
  point: ReturnType<typeof AutoMovieEngineLoftSectionNative.point> | null;
}

/*
 * One original point, before any loft or tessellation.
 */
interface Reading {
  /*
   * World point in calibration millimetres.
   */
  point: AutoMovieVector3Tuple;
  /*
   * Whether the original section is exactly its zero-radius axis point.
   */
  collapsed: boolean;
}
