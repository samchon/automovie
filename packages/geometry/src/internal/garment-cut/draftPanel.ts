import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDart,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentEdge,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";
import { cutMeet } from "./cutMeet";
import { cutParameter } from "./cutParameter";
import { cutPoint } from "./cutPoint";
import { cutPresent } from "./cutPresent";
import { cutStation } from "./cutStation";
import { cutTangent } from "./cutTangent";

// FreeSewing 8a8de5a271d9 packages/core/src/point.mjs:177-250 and
// tests/point.test.mjs:119,184. Chart Y points up here, reversing the
// sign of the sine terms used by the screen-coordinate construction.
export function draftPanel(
  piece: IAutoMovieGarmentDeclaration.IPiece,
  values: ReadonlyMap<string, number>,
): ICutChart {
  const landmarks: Map<string, IAutoMovieVector2> = new Map();
  const { point, read } = cutCoordinates(values, landmarks);
  const parameters: Map<IAutoMovieVector2, { control: IAutoMovieVector2[]; t: number }> = new Map();
  for (const p of piece.points ?? []) {
    if (!cutPresent(values, p.when)) continue;
    if (!p.id || landmarks.has(p.id)) throw new RangeError(`Repeated or empty point name ${p.id}`);
    const built: IAutoMovieVector2 = construct(p);
    // Own geometric construction can overflow binary64.
    if (Math.abs(built.x) === Infinity || Math.abs(built.y) === Infinity)
      throw new RangeError(`Unrepresentable point ${p.id}`);
    landmarks.set(p.id, built);
  }
  const runs: IAutoMovieGarmentDeclaration.IRun[] = piece.runs.filter(
    (r: IAutoMovieGarmentDeclaration.IRun): boolean => cutPresent(values, r.when),
  );
  const edges: IAutoMovieGarmentEdge[] = [];
  const lengths: Map<string, number> = new Map();
  const darts: IAutoMovieGarmentDart[] = [];
  for (const [i, run] of runs.entries()) {
    if (!run.id || lengths.has(run.id)) throw new RangeError(`Repeated or empty run name ${run.id}`);
    const next: IAutoMovieGarmentDeclaration.IRun = runs[(i + 1) % runs.length]!;
    const a: IAutoMovieVector2 = point(run.from);
    const b: IAutoMovieVector2 = point(next.from);
    if (Number(run.through !== undefined) + Number(run.bend !== undefined) + Number(run.along !== undefined) > 1)
      throw new RangeError(`Choose one construction for run ${run.id}`);
    const control: IAutoMovieVector2[] = run.along ? curve(run.along)
      : run.bend === undefined ? [a, b] : curve({ from: run.from, to: next.from, bend: run.bend });
    const start: number = run.along ? parameter(control, a) : 0;
    const end: number = run.along ? parameter(control, b) : 1;
    const steps: number = run.segments ?? (control.length === 2 ? 1 : 0);
    if (!Number.isSafeInteger(steps) || steps < 1 || steps >= 0xffffffff || (run.through && run.segments !== undefined))
      throw new RangeError(`Invalid segment count for run ${run.id}`);
    const points: IAutoMovieVector2[] = [a];
    if (run.through) points.push(...run.through.map(point));
    else for (let j: number = 1; j < steps; ++j)
      points.push(cutPoint(control, start + (end - start) * j / steps));
    points.push(b);
    const length: number = cutLength(points);
    let finished: number = length;
    for (const dart of piece.darts ?? []) {
      if (dart.run !== run.id || !cutPresent(values, dart.when)) continue;
      const intake: number = read(dart.intake);
      const depth: number = read(dart.depth);
      const at: number = dart.from === "end" ? length - read(dart.at) : read(dart.at);
      const left: number = at - intake / 2;
      const right: number = at + intake / 2;
      if (depth <= 0 || intake <= 0 || left < 0 || right > length)
        throw new RangeError(`Dart mouth or depth outside run ${run.id}`);
      const p: IAutoMovieVector2 = cutStation(points, left);
      const q: IAutoMovieVector2 = cutStation(points, right);
      const mouth: number = Math.hypot(q.x - p.x, q.y - p.y);
      if (mouth === 0) throw new RangeError("Collapsed dart mouth");
      const scale: number = depth / mouth;
      // Own ratio division can overflow binary64 on near-collapsed dart mouths.
      if (scale === Infinity) throw new RangeError("Collapsed dart mouth");
      darts.push({
        edge: run.id,
        from: piece.mirror ? 1 - right / length : left / length,
        to: piece.mirror ? 1 - left / length : right / length,
        apex: reflect({ x: (p.x + q.x) / 2 - (q.y - p.y) * scale,
          y: (p.y + q.y) / 2 + (q.x - p.x) * scale }),
      });
      finished -= intake;
    }
    lengths.set(run.id, finished);
    if (run.allowance < 0) throw new RangeError(`Negative allowance on ${run.id}`);
    const notches: { id: string; at: number }[] = [];
    for (const notch of run.notches ?? []) {
      if (!notch.id || notch.at < 0 || notch.at > 1 || notches.some(
        (n: { id: string }): boolean => n.id === notch.id,
      )) throw new RangeError(`Invalid notch on ${run.id}`);
      notches.push({ id: notch.id, at: piece.mirror ? 1 - notch.at : notch.at });
    }
    edges.push({
      id: run.id, points: piece.mirror ? points.reverse().map(reflect) : points,
      allowance: run.allowance, sampled: !run.through,
      ...(run.opening === undefined ? {} : { opening: run.opening }),
      ...(notches.length ? { notches } : {}),
    });
  }
  for (const dart of piece.darts ?? [])
    if (!lengths.has(dart.run) && cutPresent(values, dart.when))
      throw new RangeError(`Missing dart run ${dart.run}`);
  const place: IAutoMovieGarmentDeclaration.IPlacement | undefined = piece.placement;
  const placement: IAutoMovieGarmentCut.IPlacement | undefined = place && {
    pivot: reflect(point(place.pivot ?? { x: 0, y: 0 })),
    translation: { x: read(place.translation.x), y: read(place.translation.y), z: read(place.translation.z) },
    turn: { ...(place.turn?.x === undefined ? {} : { x: read(place.turn.x) }), y: read(place.turn?.y ?? 0), z: read(place.turn?.z ?? 0) },
    ...(place.around === undefined ? {} : { around: place.around }),
    ...(place.layer === undefined ? {} : { layer: place.layer }),
  };
  if (!piece.id || Math.hypot(piece.grain.x, piece.grain.y) <= 0)
    throw new RangeError("Each piece needs a name and a nonzero grain");
  return {
    panel: { id: piece.id, grain: reflect(piece.grain), edges: piece.mirror ? edges.reverse() : edges,
      ...(darts.length ? { darts } : {}), ...(piece.spacing === undefined ? {} : { spacing: piece.spacing }), ...(piece.plies === undefined ? {} : { plies: piece.plies }) },
    landmarks, lengths, ...(placement ? { placement } : {}),
  };

  function reflect(p: IAutoMovieVector2): IAutoMovieVector2 {
    return piece.mirror ? { x: -p.x, y: p.y } : p;
  }

  function curve(c: IAutoMovieGarmentDeclaration.ICurve): IAutoMovieVector2[] {
    const from: IAutoMovieVector2 = point(c.from);
    const to: IAutoMovieVector2 = point(c.to);
    if (typeof c.bend === "string" || "x" in c.bend) return [from, point(c.bend), to];
    if (!("middle" in c.bend)) return [from, ...c.bend.map(point), to];
    // Equal handles carry the middle of a cubic three quarters of their own length.
    const middle: IAutoMovieVector2 = point(c.bend.middle);
    const x: number = 4 / 3 * (middle.x - (from.x + to.x) / 2);
    const y: number = 4 / 3 * (middle.y - (from.y + to.y) / 2);
    return [from, { x: from.x + x, y: from.y + y }, { x: to.x + x, y: to.y + y }, to];
  }

  function parameter(control: IAutoMovieVector2[], p: IAutoMovieVector2): number {
    if (same(control[0]!, p)) return 0;
    if (same(control[control.length - 1]!, p)) return 1;
    const saved: { control: IAutoMovieVector2[]; t: number } | undefined = parameters.get(p);
    if (saved && saved.control.length === control.length && saved.control.every(
      (v: IAutoMovieVector2, i: number): boolean => same(v, control[i]!),
    )) return saved.t;
    throw new RangeError("A partial curve needs endpoints on the same construction");

    function same(a: IAutoMovieVector2, b: IAutoMovieVector2): boolean {
      return a.x === b.x && a.y === b.y;
    }
  }

  function construct(p: IAutoMovieGarmentDeclaration.Construction): IAutoMovieVector2 {
    switch (p.type) {
      case "point": return point(p);
      case "shift":
      case "rotate": {
        const a: IAutoMovieVector2 = point(p.type === "shift" ? p.from : p.about);
        const b: IAutoMovieVector2 = p.type === "rotate" ? point(p.point) : a;
        const x: number = p.type === "shift" ? read(p.length) : b.x - a.x;
        const y: number = b.y - a.y;
        const t: number = read(p.degrees) * Math.PI / 180;
        return { x: a.x + x * Math.cos(t) - y * Math.sin(t), y: a.y + x * Math.sin(t) + y * Math.cos(t) };
      }
      case "toward": {
        const a: IAutoMovieVector2 = point(p.from);
        const b: IAutoMovieVector2 = point(p.to);
        let t: number;
        if (p.fraction !== undefined && p.length === undefined) {
          t = read(p.fraction);
        } else if (p.length !== undefined && p.fraction === undefined) {
          const span: number = Math.hypot(b.x - a.x, b.y - a.y);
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
        const hit: IAutoMovieVector2 | undefined = cutMeet(point(p.a[0]), point(p.a[1]), point(p.b[0]), point(p.b[1]));
        if (!hit) throw new RangeError(`No unique intersection at ${p.id}`);
        return hit;
      }
      case "clamp": {
        const a: IAutoMovieVector2 = point(p.point);
        const low: number = p.minimum === undefined ? -Infinity : read(p.minimum);
        const high: number = p.maximum === undefined ? Infinity : read(p.maximum);
        if (low > high || (p.minimum === undefined && p.maximum === undefined))
          throw new RangeError(`Invalid clamp range at ${p.id}`);
        return { ...a, [p.axis]: Math.max(low, Math.min(high, a[p.axis])) };
      }
      case "tangent": return cutTangent(point(p.from), point(p.to),
        p.start === undefined ? undefined : read(p.start), p.end === undefined ? undefined : read(p.end), p.guess);
      case "cross":
      case "along": {
        const control: IAutoMovieVector2[] = curve(p.curve);
        const first: IAutoMovieGarmentDeclaration.Coordinate | undefined = p.type === "cross" ? p.x : p.fraction;
        const last: IAutoMovieGarmentDeclaration.Coordinate | undefined = p.type === "cross" ? p.y : p.length;
        const t: number | undefined = first !== undefined && last === undefined
          ? cutParameter(control, p.type === "cross" ? "x" : "fraction", read(first))
          : last !== undefined && first === undefined ? cutParameter(control, p.type === "cross" ? "y" : "length", read(last))
          : undefined;
        if (t === undefined) throw new RangeError(`No unique station at ${p.id}`);
        const found: IAutoMovieVector2 = cutPoint(control, t);
        parameters.set(found, { control, t });
        return found;
      }
    }
  }
}
