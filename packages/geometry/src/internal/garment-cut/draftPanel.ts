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
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";
import { cutMeet } from "./cutMeet";
import { cutParameter } from "./cutParameter";
import { cutPoint } from "./cutPoint";
import { cutPresent } from "./cutPresent";
import { cutSmooth } from "./cutSmooth";
import { cutStation } from "./cutStation";
import { cutTangent } from "./cutTangent";

/**
 * Draft a panel from its landmarks. Y of the chart points up.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): points shifted and turned about others, on a screen whose Y points down
 */
export function draftPanel(
  piece: IAutoMovieGarmentDeclaration.IPiece,
  values: ReadonlyMap<string, number>,
): ICutChart {
  const landmarks: Map<string, IAutoMovieVector2> = new Map();
  const headings: Map<string, IAutoMovieVector2> = new Map();
  const { point, read } = cutCoordinates(values, { landmarks, headings });
  const parameters: Map<IAutoMovieVector2, { control: IAutoMovieVector2[]; t: number }> = new Map();
  for (const p of piece.points ?? []) {
    if (!cutPresent(values, p.when)) continue;
    if (!p.id || landmarks.has(p.id))
      throw new RangeError(`Repeated or empty point name ${p.id}`);
    const built: IAutoMovieVector2 = construct(p);
    // Own geometric construction can overflow binary64.
    if (Math.abs(built.x) === Infinity || Math.abs(built.y) === Infinity)
      throw new RangeError(`Unrepresentable point ${p.id}`);
    landmarks.set(p.id, built);
  }
  const runs: IAutoMovieGarmentDeclaration.IRun[] = piece.runs.filter(
    (r: IAutoMovieGarmentDeclaration.IRun): boolean =>
      cutPresent(values, r.when),
  );
  const edges: IAutoMovieGarmentEdge[] = [];
  const lengths: Map<string, number> = new Map();
  const darts: IAutoMovieGarmentDart[] = [];
  for (const [i, run] of runs.entries()) {
    if (!run.id || lengths.has(run.id))
      throw new RangeError(`Repeated or empty run name ${run.id}`);
    const next: IAutoMovieGarmentDeclaration.IRun = runs[(i +
      1) %
      runs.length]!;
    const a: IAutoMovieVector2 = point(run.from);
    const b: IAutoMovieVector2 = point(next.from);
    if (
      Number(run.through !== undefined) + Number(run.bend !== undefined) + Number(run.along !== undefined) >
      1
    )
      throw new RangeError(`Choose one construction for run ${run.id}`);
    const control: IAutoMovieVector2[] = run.along
      ? curve(run.along)
      : run.bend === undefined
        ? [a, b]
        : curve({ from: run.from, to: next.from, bend: run.bend });
    const start: number = run.along ? parameter(control, a) : 0;
    const end: number = run.along ? parameter(control, b) : 1;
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
    const length: number = cutLength(points);
    let finished: number = length;
    for (const dart of piece.darts ?? []) {
      if (dart.run !== run.id || !cutPresent(values, dart.when)) continue;
      const intake: number = read(dart.intake);
      if ((dart.depth === undefined) === (dart.tip === undefined))
        throw new RangeError(`Choose the depth or the tip of the dart on run ${run.id}`);
      const depth: number | undefined = dart.depth === undefined
        ? undefined
        : read(dart.depth);
      const at: number = dart.from === "end"
        ? length - read(dart.at)
        : read(dart.at);
      const left: number = at - intake / 2;
      const right: number = at + intake / 2;
      if (
        (depth !== undefined &&
        depth <= 0) ||
        intake <= 0 ||
        left < 0 ||
        right > length
      )
        throw new RangeError(`Dart mouth or depth outside run ${run.id}`);
      const p: IAutoMovieVector2 = cutStation(points, left);
      const q: IAutoMovieVector2 = cutStation(points, right);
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
        leg(p, apex, dart.legs?.[0] ?? {}),
        leg(q, apex, dart.legs?.[1] ?? {}),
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
    lengths.set(run.id, finished);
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
    edges.push({
      id: run.id,
      points: piece.mirror ? points.reverse().map(reflect) : points,
      allowance: run.allowance,
      sampled: !corners,
      ...(sag > 0 && { sag }),
      ...(run.opening === undefined ? {} : { opening: run.opening }),
      ...(notches.length ? { notches } : {}),
    });
  }
  for (const dart of piece.darts ?? [])
    if (!lengths.has(dart.run) && cutPresent(values, dart.when))
      throw new RangeError(`Missing dart run ${dart.run}`);
  const innerDarts: IAutoMovieGarmentInnerDart[] = [];
  for (const { id, when, from, to, legs, ease } of piece.innerDarts ?? []) {
    if (!cutPresent(values, when)) continue;
    if (!id || innerDarts.some((other) => other.id === id))
      throw new RangeError(`Repeated or empty dart name ${id}`);
    const [a, b] = [point(from), point(to)];
    const [first, second] = [leg(a, b, legs[0]), leg(a, b, legs[1])];
    join(`Dart ${id}`, first, second, ease);
    innerDarts.push({ id, legs: [flip(first), flip(second)] });
  }
  const openings: IAutoMovieGarmentPanelOpening[] = [];
  for (const { id, when, from, to, legs } of piece.openings ?? []) {
    if (!cutPresent(values, when)) continue;
    if (!id || openings.some((other) => other.id === id))
      throw new RangeError(`Repeated or empty opening name ${id}`);
    const [a, b] = [point(from), point(to)];
    const drawn = legs.map((lip) => {
      if (!lip.id || lengths.has(lip.id))
        throw new RangeError(`Repeated or empty lip name ${lip.id}`);
      if (lip.allowance < 0)
        throw new RangeError(`Negative allowance on ${lip.id}`);
      const { points, ...rest } = flip(leg(a, b, lip));
      lengths.set(lip.id, cutLength(points));
      return { id: lip.id, points, allowance: lip.allowance, ...rest,
        ...(lip.opening === undefined ? {} : { opening: lip.opening }) };
    }) as [IAutoMovieGarmentEdge, IAutoMovieGarmentEdge];
    // The cloth lies to the left of a lip, so the two go clockwise round the hole.
    const [first, second] = measurePlanarArea(
      [...drawn[0].points, ...drawn[1].points.slice(1, -1).reverse()],
    ) < 0 ? drawn : [drawn[1], drawn[0]];
    openings.push({
      id,
      lips: [first, { ...second, points: [...second.points].reverse() }],
    });
  }
  const place: IAutoMovieGarmentDeclaration.IPlacement | undefined = piece.placement;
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
          : [curve({ from, to, bend: bend! })],
        steps,
      ),
      sampled: true,
    };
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

  function curve(c: IAutoMovieGarmentDeclaration.ICurve): IAutoMovieVector2[] {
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

  function parameter(
    control: IAutoMovieVector2[],
    p: IAutoMovieVector2,
  ): number {
    if (same(control[0]!, p)) return 0;
    if (same(control[control.length - 1]!, p)) return 1;
    const saved: { control: IAutoMovieVector2[]; t: number } | undefined = parameters.get(
      p,
    );
    if (saved && saved.control.length === control.length && saved.control.every(
      (v: IAutoMovieVector2, i: number): boolean => same(v, control[i]!),
    )) return saved.t;
    throw new RangeError(
      "A partial curve needs endpoints on the same construction",
    );

    function same(a: IAutoMovieVector2, b: IAutoMovieVector2): boolean {
      return a.x === b.x && a.y === b.y;
    }
  }

  function construct(
    p: IAutoMovieGarmentDeclaration.Construction,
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
      case "cross":
      case "along": {
        const control: IAutoMovieVector2[] = curve(p.curve);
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
        const found: IAutoMovieVector2 = cutPoint(control, t);
        parameters.set(found, { control, t });
        // The derivative of a Bezier curve is one of a degree less over the ways between its control points.
        headings.set(
          p.id,
          cutPoint(
            control.slice(1).map(({ x, y }, i) => ({
              x: x - control[i]!.x,
              y: y - control[i]!.y,
            })),
            t,
          ),
        );
        return found;
      }
    }
  }
}
