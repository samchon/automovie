import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDart,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentInnerDart,
  IAutoMovieGarmentLeg,
  IAutoMovieGarmentPanelOpening,
  IAutoMovieVector2,
} from "@automovie/interface";

import {
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { ICutChart } from "./ICutChart";
import type { ICutSource } from "./ICutSource";
import type { ICutSources } from "./ICutSources";
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";
import { cutMeet } from "./cutMeet";
import { cutParameter } from "./cutParameter";
import { cutPoint } from "./cutPoint";
import { cutPresent } from "./cutPresent";
import { cutSmooth } from "./cutSmooth";
import { cutTangent } from "./cutTangent";
import { prepareCutStation } from "./prepareCutStation";
import { prepareCutStep } from "./prepareCutStep";

/**
 * Prepare the drafting of a panel from its landmarks. Y of the chart points up.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): points shifted and turned about others, on a screen whose Y points down
 * @returns `draw`, which draws the panel with some figures, and `measure`, which answers the
 *   lengths of the named runs and lips and draws no others. Both draw again only the points, runs,
 *   inner darts and openings that read something else than the last time.
 */
export function draftPanel(
  piece: IAutoMovieGarmentDeclaration.IPiece,
): {
  draw: (values: ICutSource<number>) => ICutChart;
  measure: (values: ICutSource<number>, wanted: ReadonlySet<string>) => ReadonlyMap<string, number>;
} {
  const placeOf = prepareCutStep<IPlace>();
  const runOf = prepareCutStep<IDrawnRun>();
  const dartOf = prepareCutStep<IAutoMovieGarmentInnerDart>();
  const openingOf = prepareCutStep<IDrawnOpening>();
  /** The darts of each run, in stated order. */
  const dartsByRun: Map<string, IAutoMovieGarmentDeclaration.IDart[]> = new Map();
  for (const dart of piece.darts ?? []) {
    const row: IAutoMovieGarmentDeclaration.IDart[] | undefined = dartsByRun.get(dart.run);
    if (row) row.push(dart);
    else dartsByRun.set(dart.run, [dart]);
  }
  return {
    draw: (values) => draft(values),
    measure: (values, wanted) => draft(values, wanted).lengths,
  };

  /** Draw the panel. With wanted names, the chart holds only their runs and openings. */
  function draft(values: ICutSource<number>, wanted?: ReadonlySet<string>): ICutChart {
    const landmarks: Map<string, IAutoMovieVector2> = new Map();
    const headings: Map<string, IAutoMovieVector2> = new Map();
    /** Where on its curve each landmark lies that was found on one. */
    const stations: Map<IAutoMovieVector2, IStation> = new Map();
    const sources: ICutSources = { values, landmarks, headings };
    for (const p of piece.points ?? []) {
      if (!cutPresent(values, p.when)) continue;
      if (!p.id || landmarks.has(p.id))
        throw new RangeError(`Repeated or empty point name ${p.id}`);
      const { place, heading, station } = placeOf([p], sources, (known) =>
        construct(p, cutCoordinates(known.values, known)));
      landmarks.set(p.id, place);
      if (heading) headings.set(p.id, heading);
      if (station) stations.set(place, station);
    }
    const runs: IAutoMovieGarmentDeclaration.IRun[] = piece.runs.filter(
      (r: IAutoMovieGarmentDeclaration.IRun): boolean =>
        cutPresent(values, r.when),
    );
    const edges: IAutoMovieGarmentEdge[] = [];
    const lengths: Map<string, number> = new Map();
    const darts: IAutoMovieGarmentDart[] = [];
    /** The names of the runs and lips, whether they are drawn or not. */
    const names: Set<string> = new Set();
    for (const [i, run] of runs.entries()) {
      if (!run.id || names.has(run.id))
        throw new RangeError(`Repeated or empty run name ${run.id}`);
      names.add(run.id);
      if (wanted && !wanted.has(run.id)) continue;
      const next: IAutoMovieGarmentDeclaration.IRun = runs[(i + 1) % runs.length]!;
      // A station belongs to the record of its landmark, so the step need not note it apart.
      const drawn: IDrawnRun = runOf([run, next], sources, (known) =>
        drawRun(run, next, known, stations));
      edges.push(drawn.edge);
      lengths.set(run.id, drawn.finished);
      darts.push(...drawn.darts);
    }
    for (const dart of piece.darts ?? [])
      if (!names.has(dart.run) && cutPresent(values, dart.when))
        throw new RangeError(`Missing dart run ${dart.run}`);
    const innerDarts: IAutoMovieGarmentInnerDart[] = [];
    // No length of a run or of a lip reads an inner dart.
    for (const dart of wanted ? [] : piece.innerDarts ?? []) {
      if (!cutPresent(values, dart.when)) continue;
      if (!dart.id || innerDarts.some((other) => other.id === dart.id))
        throw new RangeError(`Repeated or empty dart name ${dart.id}`);
      innerDarts.push(dartOf([dart], sources, (known) => drawInnerDart(dart, known)));
    }
    const openings: IAutoMovieGarmentPanelOpening[] = [];
    const opened: Set<string> = new Set();
    for (const opening of piece.openings ?? []) {
      if (!cutPresent(values, opening.when)) continue;
      const { id, legs } = opening;
      if (!id || opened.has(id))
        throw new RangeError(`Repeated or empty opening name ${id}`);
      opened.add(id);
      const wrong: IAutoMovieGarmentDeclaration.ILip | undefined = legs.find(
        (lip, i) => !lip.id || names.has(lip.id) || (i > 0 && lip.id === legs[0].id),
      );
      if (wrong) throw new RangeError(`Repeated or empty lip name ${wrong.id}`);
      for (const lip of legs) names.add(lip.id);
      if (wanted && !legs.some((lip) => wanted.has(lip.id))) continue;
      const drawn: IDrawnOpening = openingOf([opening], sources, (known) =>
        drawOpening(opening, known));
      for (const [i, lip] of legs.entries()) lengths.set(lip.id, drawn.lengths[i]!);
      openings.push(drawn.opening);
    }
    const { point, read } = cutCoordinates(values, sources);
    const place: IAutoMovieGarmentDeclaration.IPlacement | undefined = wanted ? undefined : piece.placement;
    const placement: IAutoMovieGarmentCut.IPlacement | undefined = place && {
      pivot: reflect(point(place.pivot ?? { x: 0, y: 0 })),
      translation: { x: read(place.translation.x), y: read(place.translation.y), z: read(place.translation.z) },
      turn: { ...(place.turn?.x === undefined ? {} : { x: read(place.turn.x) }), y: read(place.turn?.y ?? 0), z: read(place.turn?.z ?? 0) },
      ...(place.around === undefined ? {} : { around: place.around }),
      ...(place.within && { within: true }),
      ...(place.layer === undefined ? {} : { layer: place.layer }),
    };
    if (!piece.id || hypotBinary64(piece.grain.x, piece.grain.y) <= 0)
      throw new RangeError("Each piece needs a name and a nonzero grain");
    return {
      panel: {
        id: piece.id,
        grain: reflect(piece.grain),
        edges: piece.mirror ? edges.reverse() : edges,
        ...(darts.length ? { darts } : {}),
        ...(innerDarts.length ? { innerDarts } : {}),
        ...(openings.length ? { openings } : {}),
        ...(piece.spacing === undefined ? {} : { spacing: piece.spacing }),
        ...(piece.plies === undefined ? {} : { plies: piece.plies }),
        ...(piece.fabric === undefined ? {} : { fabric: piece.fabric }),
      },
      landmarks,
      headings,
      lengths,
      ...(placement ? { placement } : {}),
    };
  }

  /** Draw a run up to the start of the next one, with the darts on it. */
  function drawRun(
    run: IAutoMovieGarmentDeclaration.IRun,
    next: IAutoMovieGarmentDeclaration.IRun,
    known: ICutSources,
    stations: ReadonlyMap<IAutoMovieVector2, IStation>,
  ): IDrawnRun {
    const { point, read }: ICutReader = cutCoordinates(known.values, known);
    const a: IAutoMovieVector2 = point(run.from);
    const b: IAutoMovieVector2 = point(next.from);
    if (
      Number(run.through !== undefined) + Number(run.bend !== undefined) + Number(run.along !== undefined) >
      1
    )
      throw new RangeError(`Choose one construction for run ${run.id}`);
    const control: IAutoMovieVector2[] = run.along
      ? curve(run.along, point)
      : run.bend === undefined
        ? [a, b]
        : curve({ from: run.from, to: next.from, bend: run.bend }, point);
    const start: number = run.along ? parameter(control, a, stations.get(a)) : 0;
    const end: number = run.along ? parameter(control, b, stations.get(b)) : 1;
    const steps: number = run.segments ?? (control.length === 2 ? 1 : 0);
    if (!counts(steps))
      throw new RangeError(`Invalid segment count for run ${run.id}`);
    /** The stated places of a run that has a corner at each of them. */
    const corners: readonly IAutoMovieVector2[] | undefined = run.segments === undefined
      ? run.through?.map(point)
      : undefined;
    const curves: readonly (readonly IAutoMovieVector2[])[] = corners
      ? []
      : run.through
        ? cutSmooth([a, ...run.through.map(point), b])
        : [control];
    const sag: number = Math.max(
      0,
      ...curves.map((control) => bow(control, (end - start) / steps)),
    );
    const points: IAutoMovieVector2[] = corners
      ? [a, ...corners]
      : sample(curves, steps, start, end);
    // Each end is the landmark itself, whatever the curve gives there.
    points[0] = a;
    if (corners) points.push(b);
    else points[points.length - 1] = b;
    const at: ReturnType<typeof prepareCutStation> = prepareCutStation(points);
    const length: number = at.total;
    let finished: number = length;
    const darts: IAutoMovieGarmentDart[] = [];
    for (const dart of dartsByRun.get(run.id) ?? []) {
      if (!cutPresent(known.values, dart.when)) continue;
      const intake: number = read(dart.intake);
      if ((dart.depth === undefined) === (dart.tip === undefined))
        throw new RangeError(`Choose the depth or the tip of the dart on run ${run.id}`);
      const depth: number | undefined = dart.depth === undefined
        ? undefined
        : read(dart.depth);
      const middle: number = dart.from === "end"
        ? length - read(dart.at)
        : read(dart.at);
      const left: number = middle - intake / 2;
      const right: number = middle + intake / 2;
      if (
        (depth !== undefined &&
        depth <= 0) ||
        intake <= 0 ||
        left < 0 ||
        right > length
      )
        throw new RangeError(`Dart mouth or depth outside run ${run.id}`);
      const p: IAutoMovieVector2 = at(left);
      const q: IAutoMovieVector2 = at(right);
      const mouth: number = hypotBinary64(q.x - p.x, q.y - p.y);
      if (mouth === 0) throw new RangeError("Collapsed dart mouth");
      let apex: IAutoMovieVector2;
      if (depth === undefined) apex = point(dart.tip!);
      else {
        const scale: number = depth / mouth;
        // Own ratio division can overflow binary64 on near-collapsed dart mouths.
        if (scale === Infinity) throw new RangeError("Collapsed dart mouth");
        apex =
          { x: (p.x + q.x) / 2 - (q.y - p.y) * scale, y: (p.y + q.y) / 2 + (q.x - p.x) * scale };
      }
      const [first, second] = [
        leg(p, apex, dart.legs?.[0] ?? {}, point),
        leg(q, apex, dart.legs?.[1] ?? {}, point),
      ];
      join(`Dart on run ${run.id}`, first, second, dart.ease);
      darts.push({
        edge: run.id,
        from: piece.mirror ? 1 - right / length : left / length,
        to: piece.mirror ? 1 - left / length : right / length,
        apex: reflect(apex),
        ...(dart.legs && { legs: piece.mirror ? [flip(second), flip(first)] : [first, second] }),
      });
      finished -= intake;
    }
    if (run.allowance < 0)
      throw new RangeError(`Negative allowance on ${run.id}`);
    const notches: { id: string; at: number }[] = [];
    for (const notch of run.notches ?? []) {
      if (!notch.id || notch.at < 0 || notch.at > 1 || notches.some(
        (n: { id: string }): boolean => n.id === notch.id,
      )) throw new RangeError(`Invalid notch on ${run.id}`);
      notches.push({
        id: notch.id,
        at: piece.mirror ? 1 - notch.at : notch.at,
      });
    }
    return {
      edge: {
        id: run.id,
        points: piece.mirror ? points.reverse().map(reflect) : points,
        allowance: run.allowance,
        sampled: !corners,
        ...(sag > 0 && { sag }),
        ...(run.opening === undefined ? {} : { opening: run.opening }),
        ...(notches.length ? { notches } : {}),
      },
      finished,
      darts,
    };
  }

  function drawInnerDart(
    { id, from, to, legs, ease }: IAutoMovieGarmentDeclaration.IInnerDart,
    known: ICutSources,
  ): IAutoMovieGarmentInnerDart {
    const { point }: ICutReader = cutCoordinates(known.values, known);
    const [a, b] = [point(from), point(to)];
    const [first, second] = [leg(a, b, legs[0], point), leg(a, b, legs[1], point)];
    join(`Dart ${id}`, first, second, ease);
    return { id, legs: [flip(first), flip(second)] };
  }

  function drawOpening(
    { id, from, to, legs }: IAutoMovieGarmentDeclaration.IOpening,
    known: ICutSources,
  ): IDrawnOpening {
    const { point }: ICutReader = cutCoordinates(known.values, known);
    const [a, b] = [point(from), point(to)];
    const drawn = legs.map((lip) => {
      if (lip.allowance < 0)
        throw new RangeError(`Negative allowance on ${lip.id}`);
      const { points, ...rest } = flip(leg(a, b, lip, point));
      return { id: lip.id, points, allowance: lip.allowance, ...rest,
        ...(lip.opening === undefined ? {} : { opening: lip.opening }) };
    }) as [IAutoMovieGarmentEdge, IAutoMovieGarmentEdge];
    // The cloth lies to the left of a lip, so the two go clockwise round the hole.
    const [first, second] = measurePlanarArea(
      [...drawn[0].points, ...drawn[1].points.slice(1, -1).reverse()],
    ) < 0 ? drawn : [drawn[1], drawn[0]];
    return {
      opening: { id, lips: [first, { ...second, points: [...second.points].reverse() }] },
      lengths: [cutLength(drawn[0].points), cutLength(drawn[1].points)],
    };
  }

  function reflect(p: IAutoMovieVector2): IAutoMovieVector2 {
    return piece.mirror ? { x: -p.x, y: p.y } : p;
  }

  function flip(
    { points, ...rest }: IAutoMovieGarmentLeg,
  ): IAutoMovieGarmentLeg {
    return { points: points.map(reflect), ...rest };
  }

  /** One side of a dart or of an opening, from its first end to its second. */
  function leg(
    from: IAutoMovieVector2, to: IAutoMovieVector2, { through, bend, segments: steps }: IAutoMovieGarmentDeclaration.ILeg,
    point: ICutReader["point"],
  ): IAutoMovieGarmentLeg {
    if (through && bend !== undefined)
      throw new RangeError(`Choose one construction for a leg of piece ${piece.id}`);
    if (bend === undefined && (!through || steps === undefined))
      return { points: [from, ...(through ?? []).map(point), to] };
    if (steps === undefined || !counts(steps))
      throw new RangeError(`Invalid segment count for a leg of piece ${piece.id}`);
    return {
      points: sample(
        through
          ? cutSmooth([from, ...through.map(point), to])
          : [curve({ from, to, bend: bend! }, point)],
        steps,
      ),
      sampled: true,
    };
  }

  /** Refuse two legs that do not fit each other when they are sewn. */
  function join(
    owner: string,
    a: IAutoMovieGarmentLeg,
    b: IAutoMovieGarmentLeg,
    ease: number | "spread" = 0,
  ): void {
    const [first, second] = [cutLength(a.points), cutLength(b.points)];
    const reach: number = [...a.points, ...b.points].reduce(
      (most, { x, y }) => Math.max(most, Math.abs(x), Math.abs(y)),
      0,
    );
    if (
      ease !== "spread" &&
      Math.abs(first - second - ease) > weldDistance(first + second + reach)
    )
      throw new RangeError(`${owner} of piece ${piece.id} has legs of ${first} m and ${second} m`);
  }
}

/** Reads the places and the coordinates of a declaration. */
type ICutReader = ReturnType<typeof cutCoordinates>;

/** A place on a curve, by the curve's own parameter. */
interface IStation {
  readonly control: readonly IAutoMovieVector2[];
  readonly t: number;
}

interface IPlace {
  readonly place: IAutoMovieVector2;

  /** Which way the curve goes on at a place that was found on one, of any length. */
  readonly heading?: IAutoMovieVector2;
  readonly station?: IStation;
}

interface IDrawnRun {
  readonly edge: IAutoMovieGarmentEdge;

  /** The length that is left when the darts are sewn. */
  readonly finished: number;
  readonly darts: readonly IAutoMovieGarmentDart[];
}

interface IDrawnOpening {
  readonly opening: IAutoMovieGarmentPanelOpening;

  /** The length of each lip, in the order in which they are declared. */
  readonly lengths: readonly [number, number];
}

function counts(steps: number): boolean {
  return Number.isSafeInteger(steps) && steps >= 1 && steps < 0xffffffff;
}

/** Places in equal steps of the parameter along each of some curves that go on from one another. */
function sample(
  curves: readonly (readonly IAutoMovieVector2[])[], steps: number, start: number = 0, end: number = 1,
): IAutoMovieVector2[] {
  return curves.flatMap((control, k) =>
    Array.from({ length: k === 0 ? steps + 1 : steps }, (_, i) =>
      cutPoint(
        control,
        start + (end - start) * (i + (k === 0 ? 0 : 1)) / steps,
      ),
    ),
  );
}

/**
 * Largest distance between a Bezier curve and the chords of equal steps of its
 * parameter: an eighth of the squared step times the largest second derivative,
 * which no second difference of the control points exceeds.
 */
function bow(control: readonly IAutoMovieVector2[], step: number): number {
  const degree: number = control.length - 1;
  let bend: number = 0;
  for (let i: number = 2; i < control.length; ++i) {
    const [a, b, c] = [control[i - 2]!, control[i - 1]!, control[i]!];
    bend =
      Math.max(bend, hypotBinary64(a.x - 2 * b.x + c.x, a.y - 2 * b.y + c.y));
  }
  return degree * (degree - 1) * bend * step * step / 8;
}

/** The control points of a curve. */
function curve(
  c: IAutoMovieGarmentDeclaration.ICurve,
  point: ICutReader["point"],
): IAutoMovieVector2[] {
  const from: IAutoMovieVector2 = point(c.from);
  const to: IAutoMovieVector2 = point(c.to);
  if (typeof c.bend === "string" || "x" in c.bend)
    return [from, point(c.bend), to];
  if (!("middle" in c.bend)) return [from, ...c.bend.map(point), to];
  // Equal handles carry the middle of a cubic three quarters of their own length.
  const middle: IAutoMovieVector2 = point(c.bend.middle);
  const x: number = 4 / 3 * (middle.x - (from.x + to.x) / 2);
  const y: number = 4 / 3 * (middle.y - (from.y + to.y) / 2);
  return [
    from,
    { x: from.x + x, y: from.y + y },
    { x: to.x + x, y: to.y + y },
    to,
  ];
}

/** Where on a curve a run ends: at the curve's own end or at a place found on the same curve. */
function parameter(
  control: readonly IAutoMovieVector2[],
  p: IAutoMovieVector2,
  station: IStation | undefined,
): number {
  if (same(control[0]!, p)) return 0;
  if (same(control[control.length - 1]!, p)) return 1;
  if (station && station.control.length === control.length && station.control.every(
    (v: IAutoMovieVector2, i: number): boolean => same(v, control[i]!),
  )) return station.t;
  throw new RangeError(
    "A partial curve needs endpoints on the same construction",
  );
}

function same(a: IAutoMovieVector2, b: IAutoMovieVector2): boolean {
  return a.x === b.x && a.y === b.y;
}

/** Find a landmark from the ones before it. */
function construct(
  p: IAutoMovieGarmentDeclaration.Construction,
  reader: ICutReader,
): IPlace {
  const { point, read } = reader;
  if (p.type !== "cross" && p.type !== "along")
    return { place: checked(p.id, locate(p, reader)) };
  const control: IAutoMovieVector2[] = curve(p.curve, point);
  const first: IAutoMovieGarmentDeclaration.Coordinate | undefined = p.type === "cross"
    ? p.x
    : p.fraction;
  const last: IAutoMovieGarmentDeclaration.Coordinate | undefined = p.type === "cross"
    ? p.y
    : p.length;
  const t: number | undefined = first !== undefined && last === undefined
    ? cutParameter(
        control,
        p.type === "cross" ? "x" : "fraction",
        read(first),
      )
    : last !== undefined && first === undefined
      ? cutParameter(
          control,
          p.type === "cross" ? "y" : "length",
          read(last),
        )
      : undefined;
  if (t === undefined)
    throw new RangeError(`No unique station at ${p.id}`);
  return {
    // The end of a curve is the record of another landmark, which has a station of its own.
    place: checked(p.id, { ...cutPoint(control, t) }),
    // The derivative of a Bezier curve is one of a degree less over the ways between its control points.
    heading: cutPoint(
      control.slice(1).map(({ x, y }, i) => ({
        x: x - control[i]!.x,
        y: y - control[i]!.y,
      })),
      t,
    ),
    station: { control, t },
  };
}

function checked(id: string, place: IAutoMovieVector2): IAutoMovieVector2 {
  // Own geometric construction can overflow binary64.
  if (Math.abs(place.x) === Infinity || Math.abs(place.y) === Infinity)
    throw new RangeError(`Unrepresentable point ${id}`);
  return place;
}

/** The place of a landmark that is not sought on a curve. */
function locate(
  p: Exclude<IAutoMovieGarmentDeclaration.Construction, { type: "cross" | "along" }>,
  { point, read }: ICutReader,
): IAutoMovieVector2 {
  switch (p.type) {
    case "point":
      return point(p);
    case "shift":
    case "rotate": {
      const a: IAutoMovieVector2 = point(
        p.type === "shift" ? p.from : p.about,
      );
      const b: IAutoMovieVector2 = p.type === "rotate" ? point(p.point) : a;
      const x: number = p.type === "shift" ? read(p.length) : b.x - a.x;
      const y: number = b.y - a.y;
      const t: number = read(p.degrees) * Math.PI / 180;
      return {
        x: a.x + x * cosBinary64(t) - y * sinBinary64(t),
        y: a.y + x * sinBinary64(t) + y * cosBinary64(t),
      };
    }
    case "toward": {
      const a: IAutoMovieVector2 = point(p.from);
      const b: IAutoMovieVector2 = point(p.to);
      let t: number;
      if (p.fraction !== undefined && p.length === undefined) {
        t = read(p.fraction);
      } else if (p.length !== undefined && p.fraction === undefined) {
        const span: number = hypotBinary64(b.x - a.x, b.y - a.y);
        if (span === 0) throw new RangeError(`Unrepresentable point ${p.id}`);
        t = read(p.length) / span;
        // Own ratio division can overflow binary64 on tiny spans.
        if (Math.abs(t) === Infinity)
          throw new RangeError(`Unrepresentable point ${p.id}`);
      } else {
        throw new RangeError(`Unrepresentable point ${p.id}`);
      }
      return cutPoint([a, b], t);
    }
    case "meet": {
      const hit: IAutoMovieVector2 | undefined = cutMeet(
        point(p.a[0]),
        point(p.a[1]),
        point(p.b[0]),
        point(p.b[1]),
      );
      if (!hit) throw new RangeError(`No unique intersection at ${p.id}`);
      return hit;
    }
    case "clamp": {
      const a: IAutoMovieVector2 = point(p.point);
      const low: number = p.minimum === undefined
        ? -Infinity
        : read(p.minimum);
      const high: number = p.maximum === undefined
        ? Infinity
        : read(p.maximum);
      if (low > high || (p.minimum === undefined && p.maximum === undefined))
        throw new RangeError(`Invalid clamp range at ${p.id}`);
      return { ...a, [p.axis]: Math.max(low, Math.min(high, a[p.axis])) };
    }
    case "tangent":
      return cutTangent(
        point(p.from),
        point(p.to),
        p.start === undefined ? undefined : read(p.start),
        p.end === undefined ? undefined : read(p.end),
        p.guess,
      );
  }
}
