import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieGarmentSpan,
  IAutoMovieGarmentSite as Site,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { scopeFormula } from "./scopeFormula";

/** Qualify declarations and references by their owning namespace. */
export function scopeBlock({ id, part, ports }: G.IComponent): G.IBlock {
  const local = (key: string): string => `${id}.${key}`;
  const reference = (items: readonly { readonly id: string }[] = []) => {
    const names = new Set(items.map((item) => item.id));
    return (key: string): string => names.has(key) ? local(key) : key;
  };
  const piece = reference(part.pieces);
  const figure = reference([...(part.figures ?? []), ...(part.unknowns ?? [])]);
  const closure = reference(part.closures);
  const site = reference(part.sites);
  const openings = new Set<string>(part.overlays?.map((overlay) => overlay.id));
  for (const panel of part.pieces ?? [])
    for (
      const edge of
      [...panel.runs, ...(panel.openings ?? []).flatMap((
      hole,
    ) => hole.legs)]
    )
      if (edge.opening !== undefined) openings.add(edge.opening);
  const opening = (key: string): string => openings.has(key) ? local(key) : key;
  const amount = (value: D.Amount): D.Amount => typeof value === "string"
    ? figure(value)
    : value;
  const when = (value?: D.IPresence): D.IPresence | undefined =>
    value && { ...value, figure: figure(value.figure) };
  const name = (panel: string, key: string): string => piece(panel) === panel
    ? key
    : local(key);
  const coord = (value: D.Coordinate, panel: string): D.Coordinate =>
    typeof value === "number" ? value : {
      ...value,
      plus: value.plus && Object.fromEntries(Object.entries(value.plus).map((
        [key, n],
      ) => [figure(key), n])),
      of: value.of?.map((m) => m.measure === "heading"
        ? { ...m, at: name(panel, m.at) }
        : { ...m, from: point(m.from, panel), to: point(m.to, panel) }),
    };
  const point = (value: D.Point, panel: string): D.Point =>
    typeof value === "string"
      ? name(panel, value)
      : { x: coord(value.x, panel), y: coord(value.y, panel) };
  const span = (s: IAutoMovieGarmentSpan): IAutoMovieGarmentSpan =>
    ({
      ...s,
      panel: piece(s.panel),
      edge: name(s.panel, s.edge),
      when: when(s.when),
    });
  const run = (r: D.IRunName): D.IRunName =>
    ({ piece: piece(r.piece), run: name(r.piece, r.run), when: when(r.when) });
  const port = (p: G.IPort): G.IPort => ({
    spans: p.spans.map(span),
    runs: p.runs.map(run),
  });
  const line = <T extends { readonly piece: string; readonly points: readonly D.Point[] }>(
    l: T,
  ): T =>
    ({
      ...l,
      piece: piece(l.piece),
      points: l.points.map((p) => point(p, l.piece)),
    });
  const at = (where: Site.ILine | Site.IRun): Site.ILine | Site.IRun =>
    where.type === "line"
      ? line(where)
      : {
          ...where,
          piece: piece(where.piece),
          run: name(where.piece, where.run),
        };
  const edge = (where: Site.IStop["at"]): Site.IStop["at"] => where.type !== "mark"
    ? at(where)
    : {
        ...where,
        piece: piece(where.piece),
        point: point(where.point, where.piece),
        toward: point(where.toward, where.piece),
      };
  const station = (s: D.IClosureSite): D.IClosureSite =>
    ({ panel: piece(s.panel), point: point(s.point, s.panel) });
  const inherited: G.IBlock["ports"] = ports ??
    ("ports" in part ? (part as G.IBlock).ports : {});
  return {
    ports: Object.fromEntries(Object.entries(inherited).map(([key, p]) => [key, port(p)])),
    figures: part.figures?.map((f) => ({ id: local(f.id), value: scopeFormula(f.value, figure) })),
    unknowns: part.unknowns?.map((u) => ({
      id: local(u.id), below: amount(u.below),
      above: u.above === undefined ? undefined : amount(u.above),
      from: u.from === undefined ? undefined : amount(u.from),
    })),
    solve: part.solve?.map((step) => ({
      ...step, when: when(step.when), unknowns: step.unknowns.map(figure),
      lengths: step.lengths.map(({ runs, equals }) => ({
        runs: runs.map(run),
        equals: typeof equals !== "object" ? amount(equals) : {
          runs: equals.runs.map(run), plus: equals.plus === undefined ? undefined : amount(equals.plus),
        },
      })),
    })),
    pieces: (part.pieces ?? []).map((p): D.IPiece => {
      const xy = (v: D.Point): D.Point => point(v, p.id);
      const c = (v: D.Coordinate): D.Coordinate => coord(v, p.id);
      const optional = (v?: D.Coordinate): D.Coordinate | undefined => v === undefined ? undefined : c(v);
      const pair = (
        v: readonly [D.Point, D.Point],
      ): readonly [D.Point, D.Point] => [xy(v[0]), xy(v[1])];
      const bend = (b: D.Bend): D.Bend => typeof b === "string" || "x" in b ? xy(b)
        : "middle" in b ? { middle: xy(b.middle) } : pair(b);
      const curve = (v: D.ICurve): D.ICurve => ({ from: xy(v.from), to: xy(v.to), bend: bend(v.bend) });
      const construction = (v: D.Construction): D.Construction => {
        const base = { id: local(v.id), when: when(v.when) };
        switch (v.type) {
          case "point":
            return { ...v, ...base, x: c(v.x), y: c(v.y) };
          case "shift":
            return { ...v, ...base, from: xy(v.from), length: c(v.length), degrees: c(v.degrees) };
          case "toward":
            return { ...v, ...base, from: xy(v.from), to: xy(v.to), length: optional(v.length), fraction: optional(v.fraction) };
          case "rotate":
            return { ...v, ...base, point: xy(v.point), about: xy(v.about), degrees: c(v.degrees) };
          case "meet":
            return { ...v, ...base, a: pair(v.a), b: pair(v.b) };
          case "clamp":
            return { ...v, ...base, point: xy(v.point), minimum: optional(v.minimum), maximum: optional(v.maximum) };
          case "tangent":
            return { ...v, ...base, from: xy(v.from), to: xy(v.to), start: optional(v.start), end: optional(v.end) };
          case "cross":
            return { ...v, ...base, curve: curve(v.curve), x: optional(v.x), y: optional(v.y) };
          case "along":
            return { ...v, ...base, curve: curve(v.curve), length: optional(v.length), fraction: optional(v.fraction) };
        }
      };
      const leg = (v: D.ILeg): D.ILeg =>
        ({ ...v, through: v.through?.map(xy), bend: v.bend === undefined ? undefined : bend(v.bend) });
      const lip = (v: D.ILip): D.ILip =>
        ({ ...v, ...leg(v), id: local(v.id), opening: v.opening && opening(v.opening) });
      const place: D.IPlacement | undefined = p.placement;
      return {
        ...p, id: local(p.id), points: p.points?.map(construction),
        runs: p.runs.map((r) => ({
          ...r, ...leg(r), id: local(r.id), from: xy(r.from), when: when(r.when),
          along: r.along && curve(r.along), opening: r.opening && opening(r.opening),
        })),
        darts: p.darts?.map((d) => ({
          ...d, run: local(d.run), when: when(d.when), at: c(d.at), intake: c(d.intake),
          depth: optional(d.depth), tip: d.tip === undefined ? undefined : xy(d.tip),
          legs: d.legs && [leg(d.legs[0]), leg(d.legs[1])],
        })),
        innerDarts: p.innerDarts?.map((d) => ({
          ...d, id: local(d.id), when: when(d.when), from: xy(d.from), to: xy(d.to),
          legs: [leg(d.legs[0]), leg(d.legs[1])],
        })),
        openings: p.openings?.map((d) => ({
          ...d, id: local(d.id), when: when(d.when), from: xy(d.from), to: xy(d.to),
          legs: [lip(d.legs[0]), lip(d.legs[1])],
        })),
        placement: place && {
          ...place, pivot: place.pivot === undefined ? undefined : xy(place.pivot),
          translation: { x: c(place.translation.x), y: c(place.translation.y), z: c(place.translation.z) },
          turn: place.turn && { x: optional(place.turn.x), y: optional(place.turn.y), z: optional(place.turn.z) },
        },
      };
    }),
    seams: part.seams?.map((s) => ({ ...s, id: local(s.id), a: s.a.map(span), b: s.b.map(span) })),
    overlays: part.overlays?.map((o) => ({
      ...o, id: local(o.id), when: when(o.when), runs: o.runs.map(span), onto: line(o.onto),
    })),
    folds: part.folds?.map((f) => ({
      ...f, id: local(f.id), piece: piece(f.piece), when: when(f.when), degrees: coord(f.degrees, f.piece),
      points: "runs" in f.points ? { runs: f.points.runs.map((key) => name(f.piece, key)) }
        : f.points.map((v) => point(v, f.piece)),
    })),
    closures: part.closures?.map((v) => ({ id: local(v.id), left: station(v.left), right: station(v.right) })),
    finishes: part.finishes?.map((f) => ({ ...f, opening: opening(f.opening) })),
    passages: part.passages?.map((v) => ({ ...v, opening: opening(v.opening) })),
    holds: part.holds?.map((h) => ({
      ...h, opening: opening(h.opening), level: h.level === undefined ? undefined : coord(h.level, ""),
    })),
    sites: part.sites?.map((s): Site => {
      const base = { id: local(s.id), when: when(s.when) };
      switch (s.type) {
        case "ledge":
          return {
          ...s, ...base, at: edge(s.at),
          stops: s.stops?.map((stop) => ({ closure: closure(stop.closure), at: edge(stop.at) })),
        };
        case "surface":
          return { ...s, ...base, at: line(s.at) };
        case "socket":
          return {
          ...s, ...base, depth: coord(s.depth, s.at.type === "opening" ? "" : s.at.piece),
          at: s.at.type === "opening" ? { type: "opening", opening: opening(s.at.opening) } : at(s.at),
        };
      }
    }),
    solids: part.solids?.map((s) => ({ ...s, id: local(s.id), site: site(s.site), when: when(s.when) })),
    limits: part.limits?.map((l) => ({
      ...l, path: local(l.path), when: when(l.when),
      value: typeof l.value === "object" && "across" in l.value ? {
        across: l.value.across.map((v) => ({ piece: piece(v.piece), point: point(v.point, v.piece) })),
      } : coord(l.value, ""),
      above: l.above === undefined ? undefined : amount(l.above),
      below: l.below === undefined ? undefined : amount(l.below),
      minimum: l.minimum === undefined ? undefined : amount(l.minimum),
      maximum: l.maximum === undefined ? undefined : amount(l.maximum),
    })),
  };
}
