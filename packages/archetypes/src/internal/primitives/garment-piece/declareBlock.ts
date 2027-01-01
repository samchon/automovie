import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSolid,
  IAutoMovieGarmentSpan,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { garmentGroupBodies } from "./garmentGroupBodies";
import { scopeFormula } from "./scopeFormula";

/** Qualify declarations and references by their owning namespace. */
export function declareBlock({
  id,
  part,
  ports,
}: AutoMovieArchetypeGarmentPiece.IComponent): AutoMovieArchetypeGarmentPiece.IBlock {
  const local = (key: string): string => `${id}.${key}`;
  // Visit the declared templates only. The compiler decides which members exist.
  const bodies: IAutoMovieGarmentDeclaration.IGroupBody[] = [part];
  for (const body of bodies)
    for (const group of body.groups ?? []) {
      for (const [, entry] of garmentGroupBodies(group)) if (entry) bodies.push(entry);
      bodies.push(...(group.cycle ?? []));
      for (const section of group.sections ?? []) bodies.push(...section.each);
    }
  // A reference to another member of the sequence belongs to the same local family.
  const family = (key: string): string => {
    if (!key.includes("{")) return key;
    return key.replace(
      /\{([^{}.]+)\.(?:next|previous|first|last|middle|reverse|reflected)\}/g,
      "{$1}",
    );
  };
  const panels = new Set<string>();
  const figures = new Set<string>();
  const closures = new Set<string>();
  const sites = new Set<string>();
  const openings = new Set<string>();
  part.overlays?.forEach((overlay) => openings.add(family(overlay.id)));
  part.unknowns?.forEach((item) => figures.add(family(item.id)));
  for (const body of bodies) {
    body.pieces?.forEach((panel) => {
      panels.add(family(panel.id));
      for (const edge of panel.runs)
        if (edge.opening !== undefined) openings.add(family(edge.opening));
      panel.openings?.forEach((hole) => {
        hole.legs.forEach((edge) => {
          if (edge.opening !== undefined) openings.add(family(edge.opening));
        });
      });
    });
    body.figures?.forEach((item) => figures.add(family(item.id)));
    body.closures?.forEach((item) => closures.add(family(item.id)));
    body.sites?.forEach((item) => sites.add(family(item.id)));
    if (body.runs)
      for (const runs of Object.values(body.runs))
        for (const edge of runs)
          if (edge.opening !== undefined) openings.add(family(edge.opening));
    if (body.openings)
      for (const runs of Object.values(body.openings))
        for (const key of Object.values(runs))
          if (key !== null) openings.add(family(key));
  }
  const reference = (names: ReadonlySet<string>) => (key: string): string =>
    names.has(family(key)) ? local(key) : key;
  const piece = reference(panels);
  const figure = reference(figures);
  const closure = reference(closures);
  const site = reference(sites);
  const opening = reference(openings);
  const amount = (value: IAutoMovieGarmentDeclaration.Amount): IAutoMovieGarmentDeclaration.Amount =>
    typeof value === "string" ? figure(value) : value;
  const outline = (
    points: IAutoMovieGarmentSolid.IPlate["outer"],
  ): IAutoMovieGarmentSolid.IPlate["outer"] =>
    points.map((p) =>
      "center" in p ? p : { x: amount(p.x), y: amount(p.y) }
    );
  const when = (value?: IAutoMovieGarmentDeclaration.IPresence): IAutoMovieGarmentDeclaration.IPresence | undefined =>
    value && { ...value, figure: figure(value.figure) };
  // A group can add its own points and runs to a chart supplied by the caller.
  // Keep references to that chart's original declarations in the caller's scope.
  const chartName = (kind: "points" | "runs") => {
    const additions: Map<string, Set<string>> = new Map();
    for (const body of bodies) {
      const entries: Readonly<Record<string, readonly { readonly id: string }[]>> | undefined = body[kind];
      if (entries === undefined || entries === null) continue;
      for (const [panel, items] of Object.entries(entries)) {
        const owner: string = family(panel);
        const keys: Set<string> = additions.get(owner) ?? new Set<string>();
        for (const item of items) keys.add(family(item.id));
        additions.set(owner, keys);
      }
    }
    return (panel: string, key: string): string => {
      const owner = family(panel);
      return panels.has(owner) || additions.get(owner)?.has(family(key))
        ? local(key)
        : key;
    };
  };
  const pointName = chartName("points");
  const runName = chartName("runs");
  const coord = (value: IAutoMovieGarmentDeclaration.Coordinate, panel: string): IAutoMovieGarmentDeclaration.Coordinate =>
    typeof value === "number" ? value : {
      ...value,
      plus: value.plus &&
        Object.fromEntries(
          Object.entries(value.plus).map(([key, n]) => [figure(key), amount(n)]),
        ),
      of: value.of?.map((m) =>
        m.measure === "heading"
          ? { ...m, at: pointName(panel, m.at), times: amount(m.times) }
          : {
              ...m,
              from: point(m.from, panel),
              to: point(m.to, panel),
              times: amount(m.times),
            }
      ),
    };
  const point = (value: IAutoMovieGarmentDeclaration.Point, panel: string): IAutoMovieGarmentDeclaration.Point =>
    typeof value === "string"
      ? pointName(panel, value)
      : { x: coord(value.x, panel), y: coord(value.y, panel) };
  const span = (s: IAutoMovieGarmentSpan): IAutoMovieGarmentSpan => ({
    ...s,
    panel: piece(s.panel),
    edge: runName(s.panel, s.edge),
    when: when(s.when),
  });
  const run = (r: IAutoMovieGarmentDeclaration.IRunName): IAutoMovieGarmentDeclaration.IRunName => ({
    piece: piece(r.piece),
    run: runName(r.piece, r.run),
    when: when(r.when),
  });
  const port = (p: AutoMovieArchetypeGarmentPiece.IPort): AutoMovieArchetypeGarmentPiece.IPort => ({
    spans: p.spans.map(span),
    runs: p.runs.map(run),
  });
  const line = <
    T extends { readonly piece: string; readonly points: readonly IAutoMovieGarmentDeclaration.Point[] },
  >(
    l: T,
  ): T => ({
    ...l,
    piece: piece(l.piece),
    points: l.points.map((p) => point(p, l.piece)),
  });
  const at = (where: IAutoMovieGarmentSite.ILine | IAutoMovieGarmentSite.IRun): IAutoMovieGarmentSite.ILine | IAutoMovieGarmentSite.IRun =>
    where.type === "line"
      ? line(where)
      : {
          ...where,
          piece: piece(where.piece),
          run: runName(where.piece, where.run),
        };
  const edge = (where: IAutoMovieGarmentSite.IStop["at"]): IAutoMovieGarmentSite.IStop["at"] =>
    where.type !== "mark"
      ? at(where)
      : {
          ...where,
          piece: piece(where.piece),
          point: point(where.point, where.piece),
          toward: point(where.toward, where.piece),
        };
  const station = (s: IAutoMovieGarmentDeclaration.IClosureSite): IAutoMovieGarmentDeclaration.IClosureSite => ({
    panel: piece(s.panel),
    point: point(s.point, s.panel),
  });
  const chart = (panel: string) => {
    const xy = (v: IAutoMovieGarmentDeclaration.Point): IAutoMovieGarmentDeclaration.Point => point(v, panel);
    const c = (v: IAutoMovieGarmentDeclaration.Coordinate): IAutoMovieGarmentDeclaration.Coordinate => coord(v, panel);
    const optional = (v?: IAutoMovieGarmentDeclaration.Coordinate): IAutoMovieGarmentDeclaration.Coordinate | undefined =>
      v === undefined ? undefined : c(v);
    const pair = (
      v: readonly [IAutoMovieGarmentDeclaration.Point, IAutoMovieGarmentDeclaration.Point],
    ): readonly [IAutoMovieGarmentDeclaration.Point, IAutoMovieGarmentDeclaration.Point] => [xy(v[0]), xy(v[1])];
    const bend = (b: IAutoMovieGarmentDeclaration.Bend): IAutoMovieGarmentDeclaration.Bend =>
      typeof b === "string" || "x" in b
        ? xy(b)
        : "middle" in b
        ? { middle: xy(b.middle) }
        : pair(b);
    const curve = (v: IAutoMovieGarmentDeclaration.ICurve): IAutoMovieGarmentDeclaration.ICurve => ({
      from: xy(v.from),
      to: xy(v.to),
      bend: bend(v.bend),
    });
    const construction = (v: IAutoMovieGarmentDeclaration.Construction): IAutoMovieGarmentDeclaration.Construction => {
      const base = { id: local(v.id), when: when(v.when) };
      switch (v.type) {
        case "point":
          return { ...v, ...base, x: c(v.x), y: c(v.y) };
        case "shift":
          return {
            ...v,
            ...base,
            from: xy(v.from),
            length: c(v.length),
            degrees: c(v.degrees),
          };
        case "toward":
          return {
            ...v,
            ...base,
            from: xy(v.from),
            to: xy(v.to),
            length: optional(v.length),
            fraction: optional(v.fraction),
          };
        case "rotate":
          return {
            ...v,
            ...base,
            point: xy(v.point),
            about: xy(v.about),
            degrees: c(v.degrees),
          };
        case "meet":
          return { ...v, ...base, a: pair(v.a), b: pair(v.b) };
        case "clamp":
          return {
            ...v,
            ...base,
            point: xy(v.point),
            minimum: optional(v.minimum),
            maximum: optional(v.maximum),
          };
        case "tangent":
          return {
            ...v,
            ...base,
            from: xy(v.from),
            to: xy(v.to),
            start: optional(v.start),
            end: optional(v.end),
          };
        case "cross":
          return {
            ...v,
            ...base,
            curve: curve(v.curve),
            x: optional(v.x),
            y: optional(v.y),
          };
        case "along":
          return {
            ...v,
            ...base,
            curve: curve(v.curve),
            length: optional(v.length),
            fraction: optional(v.fraction),
          };
      }
    };
    const leg = (v: IAutoMovieGarmentDeclaration.ILeg): IAutoMovieGarmentDeclaration.ILeg => ({
      ...v,
      through: v.through?.map(xy),
      bend: v.bend === undefined ? undefined : bend(v.bend),
    });
    const lip = (v: IAutoMovieGarmentDeclaration.ILip): IAutoMovieGarmentDeclaration.ILip => ({
      ...v,
      ...leg(v),
      id: local(v.id),
      opening: v.opening && opening(v.opening),
    });
    const stitch = (r: IAutoMovieGarmentDeclaration.IRun): IAutoMovieGarmentDeclaration.IRun => ({
      ...r,
      ...leg(r),
      id: local(r.id),
      from: xy(r.from),
      when: when(r.when),
      along: r.along && curve(r.along),
      opening: r.opening && opening(r.opening),
    });
    return { xy, c, optional, construction, stitch, leg, lip };
  };
  const panel = (p: IAutoMovieGarmentDeclaration.IPiece): IAutoMovieGarmentDeclaration.IPiece => {
    const { xy, c, optional, construction, stitch, leg, lip } = chart(p.id);
    const place: IAutoMovieGarmentDeclaration.IPlacement | undefined = p.placement;
    return {
      ...p,
      id: local(p.id),
      points: p.points?.map(construction),
      runs: p.runs.map(stitch),
      darts: p.darts?.map((d) => ({
        ...d,
        run: local(d.run),
        when: when(d.when),
        at: c(d.at),
        intake: c(d.intake),
        depth: optional(d.depth),
        tip: d.tip === undefined ? undefined : xy(d.tip),
        legs: d.legs && [leg(d.legs[0]), leg(d.legs[1])],
      })),
      innerDarts: p.innerDarts?.map((d) => ({
        ...d,
        id: local(d.id),
        when: when(d.when),
        from: xy(d.from),
        to: xy(d.to),
        legs: [leg(d.legs[0]), leg(d.legs[1])],
      })),
      openings: p.openings?.map((d) => ({
        ...d,
        id: local(d.id),
        when: when(d.when),
        from: xy(d.from),
        to: xy(d.to),
        legs: [lip(d.legs[0]), lip(d.legs[1])],
      })),
      placement: place && {
        ...place,
        pivot: place.pivot === undefined ? undefined : xy(place.pivot),
        translation: {
          x: c(place.translation.x),
          y: c(place.translation.y),
          z: c(place.translation.z),
        },
        turn: place.turn && {
          x: optional(place.turn.x),
          y: optional(place.turn.y),
          z: optional(place.turn.z),
        },
      },
    };
  };
  const qualifyPorts = (
    entries: AutoMovieArchetypeGarmentPiece.IBlock["ports"],
  ): AutoMovieArchetypeGarmentPiece.IBlock["ports"] =>
    Object.fromEntries(
      Object.entries(entries).map(([key, p]) => [key, port(p)]),
    );
  const group = (g: IAutoMovieGarmentDeclaration.IGroup): IAutoMovieGarmentDeclaration.IGroup => ({
    ...g,
    count: { ...g.count, name: local(g.count.name) },
    ...Object.fromEntries(
      garmentGroupBodies(g).map(([key, entry]) => [key, entry && qualify(entry)]),
    ),
    sections: g.sections?.map(({ count, each }) => ({
      count: { ...count, name: local(count.name) },
      each: each.map(qualify),
    })),
    cycle: g.cycle?.map(qualify),
  });
  const qualify = (body: IAutoMovieGarmentDeclaration.IGroupBody): IAutoMovieGarmentDeclaration.IGroupBody => ({
    groups: body.groups?.map(group),
    ports: ports === undefined && body.ports
      ? qualifyPorts(body.ports)
      : undefined,
    points: body.points &&
      Object.fromEntries(
        Object.entries(body.points).map(([id, points]) => [
          piece(id),
          points.map(chart(id).construction),
        ]),
      ),
    runs: body.runs &&
      Object.fromEntries(
        Object.entries(body.runs).map(([id, runs]) => [
          piece(id),
          runs.map(chart(id).stitch),
        ]),
      ),
    openings: body.openings &&
      Object.fromEntries(
        Object.entries(body.openings).map(([id, entries]) => [
          piece(id),
          Object.fromEntries(
            Object.entries(entries).map(([run, key]) => [
              runName(id, run),
              key === null ? null : opening(key),
            ]),
          ),
        ]),
      ),
    figures: body.figures?.map((f) => ({
      id: local(f.id),
      value: scopeFormula(f.value, figure),
    })),
    pieces: body.pieces?.map(panel),
    seams: body.seams?.map((s) => ({
      ...s,
      id: local(s.id),
      a: s.a.map(span),
      b: s.b.map(span),
    })),
    closures: body.closures?.map((v) => ({
      id: local(v.id),
      left: station(v.left),
      right: station(v.right),
    })),
    sites: body.sites?.map((s): IAutoMovieGarmentSite => {
      const base = { id: local(s.id), when: when(s.when) };
      switch (s.type) {
        case "ledge":
          return {
            ...s,
            ...base,
            at: edge(s.at),
            stops: s.stops?.map((stop) => ({
              closure: closure(stop.closure),
              at: edge(stop.at),
            })),
          };
        case "surface":
          return { ...s, ...base, at: line(s.at) };
        case "socket":
          return {
            ...s,
            ...base,
            depth: coord(s.depth, s.at.type === "opening" ? "" : s.at.piece),
            at: s.at.type === "opening"
              ? { type: "opening", opening: opening(s.at.opening) }
              : at(s.at),
          };
      }
    }),
    solids: body.solids?.map((s) => ({
      ...s,
      id: local(s.id),
      site: site(s.site),
      when: when(s.when),
      offset: s.offset && {
        x: s.offset.x !== undefined ? amount(s.offset.x) : undefined,
        y: s.offset.y !== undefined ? amount(s.offset.y) : undefined,
        z: s.offset.z !== undefined ? amount(s.offset.z) : undefined,
      },
      shape: s.shape.type === "extrusion"
        ? {
            ...s.shape,
            outer: outline(s.shape.outer),
            holes: s.shape.holes?.map(outline),
          }
        : s.shape,
    })),
  });
  const inherited: AutoMovieArchetypeGarmentPiece.IBlock["ports"] = ports ?? part.ports ?? {};
  const scoped = qualify(part);
  return {
    figures: scoped.figures,
    groups: scoped.groups,
    pieces: scoped.pieces ?? [],
    seams: scoped.seams,
    closures: scoped.closures,
    sites: scoped.sites,
    solids: scoped.solids,
    ports: qualifyPorts(inherited),
    unknowns: part.unknowns?.map((u) => ({
      id: local(u.id),
      below: amount(u.below),
      above: u.above === undefined ? undefined : amount(u.above),
      from: u.from === undefined ? undefined : amount(u.from),
    })),
    solve: part.solve?.map((step) => ({
      ...step,
      when: when(step.when),
      unknowns: step.unknowns.map(figure),
      lengths: step.lengths.map(({ runs, equals }) => ({
        runs: runs.map(run),
        equals: typeof equals !== "object"
          ? amount(equals)
          : {
              runs: equals.runs.map(run),
              plus: equals.plus === undefined ? undefined : amount(equals.plus),
            },
      })),
    })),
    overlays: part.overlays?.map((o) => ({
      ...o,
      id: local(o.id),
      when: when(o.when),
      runs: o.runs.map(span),
      onto: line(o.onto),
    })),
    folds: part.folds?.map((f) => ({
      ...f,
      id: local(f.id),
      piece: piece(f.piece),
      when: when(f.when),
      degrees: coord(f.degrees, f.piece),
      points: "runs" in f.points
        ? { runs: f.points.runs.map((key) => runName(f.piece, key)) }
        : f.points.map((v) => point(v, f.piece)),
    })),
    finishes: part.finishes?.map((f) => ({
      ...f,
      opening: opening(f.opening),
    })),
    passages: part.passages?.map((v) => ({
      ...v,
      opening: opening(v.opening),
      // Sections and intervening layers belong to the wearer and dressing.
      ...(v.fit?.fastened && {
        fit: { ...v.fit, fastened: v.fit.fastened.map(closure) },
      }),
    })),
    holds: part.holds?.map((h) => ({
      ...h,
      opening: opening(h.opening),
      level: h.level === undefined ? undefined : coord(h.level, ""),
    })),
    limits: part.limits?.map((l) => ({
      ...l,
      path: local(l.path),
      when: when(l.when),
      value: typeof l.value === "object" && "across" in l.value
        ? {
            across: l.value.across.map((v) => ({
              piece: piece(v.piece),
              point: point(v.point, v.piece),
            })),
          }
        : coord(l.value, ""),
      above: l.above === undefined ? undefined : amount(l.above),
      below: l.below === undefined ? undefined : amount(l.below),
      minimum: l.minimum === undefined ? undefined : amount(l.minimum),
      maximum: l.maximum === undefined ? undefined : amount(l.maximum),
    })),
  };
}
