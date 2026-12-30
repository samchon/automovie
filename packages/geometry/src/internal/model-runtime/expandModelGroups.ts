import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { modelCountSource } from "../model-draw/modelCountSource";
import type { ModelIssues } from "./ModelIssues";
import { expandGroupRig } from "./expandGroupRig";
import { visitCountedGroups } from "./visitCountedGroups";

type Model = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration>;
type Body = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IGroupBody>;
type Member = IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>;
type Group = NonNullable<Model["groups"]>[number];
type Path = readonly (string | number)[];

/** Gather all additions once, then extend each named target once, regardless of declaration order. */
export function expandModelGroups(
  member: Member,
  groups: readonly Group[],
  selected: Readonly<Record<string, string>>,
  active: (group: Group, path: Path, condition: <T>(value: T) => T) => boolean,
  issues: ModelIssues,
): Partial<Model> {
  const bodies: Body[] = [];
  const producer = "model.bind";
  type Field = IAutoMovieCompilerQueryContext.IKey<IAutoMovieModelDeclaration>;
  const base = <Key extends Field>(key: Key) => member.field(key)?.value;
  visitCountedGroups<Body>(groups, producer, (finding) => {
    const name = finding.segments.at(-1);
    if (finding.segments.at(-2) === "count" && typeof name === "string") {
      const limit = modelCountSource(base("draw")!, selected, name);
      const interval = finding.feasible;
      if (limit?.reason === finding.reason && interval?.kind === "range" &&
          limit.minimum === interval.minimum && limit.maximum === interval.maximum &&
          issues.errors.some((error) => error.producer === "model.draw" &&
            error.kind === "range" && error.segments.at(-2) === "fixed" &&
            error.segments.at(-1) === name && Object.is(error.value, finding.value))) return;
    }
    issues.errors.push(finding);
  }, (body) => bodies.push(body), active);
  if (!bodies.length) return {};

  function collect<Value>(
    initial: readonly Value[] | undefined, read: (body: Body) => readonly Value[] | undefined,
  ): Value[] {
    const items = [...(initial ?? [])];
    for (const body of bodies) {
      const entries = read(body);
      if (entries) for (const entry of entries) items.push(entry);
    }
    return items;
  }
  function extensions<Value>(
    read: (body: Body) => Readonly<Record<string, readonly Value[]>> | undefined,
  ): Map<string, Value[]> {
    const result = new Map<string, Value[]>();
    for (const body of bodies) {
      const entries = read(body);
      if (!entries) continue;
      for (const [key, values] of Object.entries(entries)) {
        if (!result.has(key)) result.set(key, []);
        const own = result.get(key)!;
        for (const value of values) own.push(value);
      }
    }
    return result;
  }
  function missing(field: string, id: string): void {
    issues.tell(producer, "reference", ["groups", field, id],
      "The group has no compatible target for this addition.", id);
  }
  const parts = collect(base("parts"), (body) => body.parts);
  const drawings = collect(base("drawings"), (body) => body.drawings);
  const sites = collect(base("sites"), (body) => body.sites);
  const joints = collect(base("joints"), (body) => body.joints);
  const bends = collect(base("bends"), (body) => body.bends);
  const lines = collect(base("lines"), (body) => body.lines);
  const repeats = collect(base("repeats"), (body) => body.repeats);
  const initialFits = base("fits");
  const fits = collect(initialFits, (body) => body.fits);
  const initialRelations = base("relations");
  const relations = collect(initialRelations, (body) => body.relations);
  const held = extensions((body) => body.held);
  const sheetCarries = extensions((body) => body.sheetCarries);
  const walls = extensions((body) => body.walls);
  const carries = extensions((body) => body.carries);
  const bendCarries = extensions((body) => body.bendCarries);
  const fitParts = extensions<string>((body) => body.fitParts);
  const relationThings = extensions<string>((body) => body.relationThings);
  const relationFrom = extensions<string>((body) => body.relationFrom);
  const holes = extensions((body) => body.holes);
  const skinTubes = extensions((body) => body.skinTubes);
  type Cover = { parts: string[]; bones: string[] };
  const skinCovers = new Map<string, Map<string, Cover>>();
  const outlines = extensions((body) => body.outlines);
  const sweepOutlines = extensions((body) => body.sweepOutlines);
  const drawingBodies = extensions((body) => body.drawingBodies);
  const places = extensions((body) => body.places);
  type Section = NonNullable<Body["lofts"]>[string]["outer"][number];
  const lofts = new Map<string, { outer: Section[]; inner: Section[] }>();
  let physics = base("physics");
  for (const body of bodies) {
    if (body.physics) {
      if (physics) issues.tell(producer, "duplicate", ["physics"], "State the model physics once.");
      else physics = body.physics;
    }
    if (body.skinCovers) for (const [id, additions] of Object.entries(body.skinCovers)) {
      if (!skinCovers.has(id)) skinCovers.set(id, new Map());
      const covers = skinCovers.get(id)!;
      for (const [index, names] of Object.entries(additions)) {
        if (!covers.has(index)) covers.set(index, { parts: [], bones: [] });
        const cover = covers.get(index)!;
        for (const name of names.parts) cover.parts.push(name);
        for (const name of names.bones) cover.bones.push(name);
      }
    }
    if (!body.lofts) continue;
    for (const [id, rows] of Object.entries(body.lofts)) {
      if (!lofts.has(id)) lofts.set(id, { outer: [], inner: [] });
      const additions = lofts.get(id)!;
      for (const section of rows.outer) additions.outer.push(section);
      if (rows.inner) for (const section of rows.inner) additions.inner.push(section);
    }
  }
  for (const [i, part] of parts.entries()) {
    const { id, shape, yields } = part;
    const inner = holes.get(id);
    const outer = outlines.get(id);
    const sections = lofts.get(id);
    const supports = held.get(id);
    const followers = sheetCarries.get(id);
    if ((inner || outer) && shape.type === "extrusion") {
      parts[i] = { ...part, shape: {
        ...shape,
        ...(inner && { holes: [...(shape.holes ?? []), ...inner] }),
        ...(outer && { outer: [...shape.outer, ...outer] }),
      } };
      holes.delete(id);
      outlines.delete(id);
    }
    if (sections && shape.type === "loft") {
      parts[i] = { ...part, shape: {
        ...shape, outer: [...shape.outer, ...sections.outer],
        ...(sections.inner.length && { inner: [...(shape.inner ?? []), ...sections.inner] }),
      } };
      lofts.delete(id);
    }
    if (shape.type === "skin" && (skinTubes.has(id) || skinCovers.has(id))) {
      const tubes = [...shape.tubes];
      for (const [key, names] of skinCovers.get(id) ?? []) {
        const index = Number(key);
        const tube = shape.tubes[index];
        if (tube?.type !== "cover") {
          issues.tell(producer, "reference", ["groups", "skinCovers", id, key],
            "The skin has no cover at this original tube index.", key);
          continue;
        }
        tubes[index] = {
          ...tube, parts: [...tube.parts, ...names.parts], bones: [...tube.bones, ...names.bones],
        };
      }
      for (const tube of skinTubes.get(id) ?? []) tubes.push(tube);
      parts[i] = { ...part, shape: { ...shape, tubes } };
      skinTubes.delete(id);
      skinCovers.delete(id);
    }
    if ((supports || followers) && yields?.type === "sheet") {
      parts[i] = { ...parts[i]!, yields: {
        ...yields,
        ...(supports && { held: [...yields.held, ...supports] }),
        ...(followers && { carries: [...(yields.carries ?? []), ...followers] }),
      } };
      held.delete(id);
      sheetCarries.delete(id);
    }
  }
  for (const [i, drawing] of drawings.entries()) {
    const { part, form } = drawing;
    if (typeof part !== "string") continue;
    if (form.type === "group") {
      const added = drawingBodies.get(part);
      if (added) {
        drawings[i] = { ...drawing, form: { ...form, bodies: [...form.bodies, ...added] } };
        drawingBodies.delete(part);
      }
    }
    if (form.type !== "sweep") continue;
    const extra = sweepOutlines.get(part);
    const [first, ...rest] = form.sweep.stations;
    if (!extra || first?.section.type !== "polygon") continue;
    const section = { ...first.section, points: [...first.section.points, ...extra] };
    drawings[i] = { ...drawing, form: { ...form, sweep: {
      ...form.sweep, stations: [{ ...first, section }, ...rest],
    } } };
    sweepOutlines.delete(part);
  }
  for (const [i, site] of sites.entries()) {
    const barriers = walls.get(site.id);
    if (barriers && site.cover) {
      sites[i] = { ...site, cover: { ...site.cover, clear: [...site.cover.clear, ...barriers] } };
      walls.delete(site.id);
    }
  }
  for (const [i, joint] of joints.entries()) {
    const extra = carries.get(joint.id);
    if (extra) {
      joints[i] = { ...joint, carries: [...joint.carries, ...extra] };
      carries.delete(joint.id);
    }
  }
  for (const [i, bend] of bends.entries()) {
    const extra = bendCarries.get(bend.id);
    if (extra) {
      bends[i] = { ...bend, carries: [...(bend.carries ?? []), ...extra] };
      bendCarries.delete(bend.id);
    }
  }
  for (const [key, extra] of fitParts) {
    const fit = initialFits?.[Number(key)];
    if (!fit) missing("fitParts", key);
    else fits[Number(key)] = { ...fit, parts: [...fit.parts, ...extra] };
  }
  for (const [key, extra] of relationThings) {
    const index = Number(key);
    const relation = initialRelations?.[index];
    if (!relation) missing("relationThings", key);
    else relations[index] = { ...relation, things: [...relation.things, ...extra] };
  }
  for (const [key, extra] of relationFrom) {
    const index = Number(key);
    const relation = relations[index];
    if (!initialRelations?.[index] || relation?.type !== "apart") missing("relationFrom", key);
    else relations[index] = { ...relation, from: [...relation.from, ...extra] };
  }
  for (const [i, repeat] of repeats.entries()) {
    const id = repeat.parts?.[0];
    if (id === undefined || repeat.course.type !== "places") continue;
    const anchors = places.get(id);
    if (!anchors) continue;
    repeats[i] = { ...repeat, course: {
      ...repeat.course, places: [...repeat.course.places, ...anchors],
    } };
    places.delete(id);
  }
  for (const [field, remaining] of Object.entries({
    held, sheetCarries, walls, carries, bendCarries, holes, lofts, places, outlines, sweepOutlines, drawingBodies,
    skinTubes, skinCovers,
  }))
    for (const id of remaining.keys()) missing(field, id);
  const rig = expandGroupRig(base("rig"), bodies, producer, (error) => issues.errors.push(error));
  const outputs = collect(base("outputs"), (body) => body.outputs);
  const formings = collect(base("formings"), (body) => body.formings);
  return {
    parts, sites, joints, bends, repeats, physics, rig,
    ...(lines.length && { lines }),
    ...(fits.length && { fits }),
    ...(outputs.length && { outputs }),
    ...(formings.length && { formings }),
    drawings,
    connections: collect(base("connections"), (body) => body.connections),
    relations,
  };
}
