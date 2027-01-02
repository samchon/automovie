import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { expandGroupRig } from "../model-runtime/expandGroupRig";
import { holdsGroupCondition } from "../model-runtime/holdsGroupCondition";
import { visitCountedGroups } from "../model-runtime/visitCountedGroups";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { setOwnProperty } from "./setOwnProperty";

type Body = IAutoMoviePartAssembly.IGroupBody;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Port = IAutoMoviePartLeaf["ports"][string];
type Site = NonNullable<IAutoMoviePartLeaf["sites"]>[string];
type Position = NonNullable<NonNullable<IAutoMoviePartLeaf["form"]>["rows"][number]["ports"]>[string];

interface IChild {
  holes?: NonNullable<Body["childHoles"]>[string][number][];
  outline?: NonNullable<Body["childOutlines"]>[string][number][];
  knots?: NonNullable<Body["childLoftOutlines"]>[string][number][];
  ports?: Record<string, Port>;
  sites?: Record<string, Site>;
  copies?: IAutoMoviePartCopy[];
  rows?: Map<number, Record<string, Position>>;
  drawing?: IAutoMoviePartLeaf["drawing"];
}

/** Lower one assembly before choosing uses. The resulting declaration has no groups to replay. */
export function expandPartGroups(
  assembly: IAutoMoviePartAssembly,
  tell: (finding: Finding) => void,
  expandChild: (child: IAutoMoviePartAssembly) => IAutoMoviePartAssembly | undefined,
  debit?: (count: number) => void,
): IAutoMoviePartAssembly {
  const { groups, childDrawings, forwardGroups, ...base } = assembly;
  const producer = "partModel.bind";
  const bodies: Body[] = [];
  const uses = { ...base.uses };
  const joins = { ...base.joins };
  const sites = { ...base.sites };
  const ports = { ...base.ports };
  const controls = { ...base.controls };
  const lines = { ...base.lines };
  const webs = { ...base.webs };
  const covers = { ...base.covers };
  let totalKg = base.totalKg;
  const outputs = [...(base.outputs ?? [])];
  const bends = [...(base.bends ?? [])];
  const fits = [...(base.fits ?? [])];
  const relations = [...(base.relations ?? [])];
  const relationThings = new Map<number, string[]>();
  const relationFrom = new Map<number, string[]>();
  const drawings = { ...childDrawings };
  const children = new Map<string, IChild>();
  function child(name: string): IChild {
    if (!children.has(name)) children.set(name, {});
    return children.get(name)!;
  }
  function append<T>(
    target: Record<string, T>, entries: Readonly<Record<string, T>> | undefined,
    ...path: (string | number)[]
  ): void {
    if (!entries) return;
    for (const [name, entry] of Object.entries(entries)) {
      if (Object.hasOwn(target, name))
        tell(familyFinding(producer, "duplicate", [...path, name], name,
          "A member already has this name.", "Give each member a distinct name."));
      else setOwnProperty(target, name, entry);
    }
  }
  visitCountedGroups<Body>(groups ?? [], producer, tell, (body, path) => {
    bodies.push(body);
    append(uses, body.uses, ...path, "uses");
    append(joins, body.joins, ...path, "joins");
    append(sites, body.sites, ...path, "sites");
    append(ports, body.ports, ...path, "ports");
    append(controls, body.controls, ...path, "controls");
    append(lines, body.lines, ...path, "lines");
    append(webs, body.webs, ...path, "webs");
    append(covers, body.covers, ...path, "covers");
    if (body.totalKg !== undefined) {
      if (totalKg !== undefined)
        tell(familyFinding(producer, "duplicate", [...path, "totalKg"], null,
          "The assembly already has a total mass.", "State one total mass for the active assembly."));
      else totalKg = body.totalKg;
    }
    append(drawings, body.childDrawings, ...path, "childDrawings");
    if (body.outputs) for (const output of body.outputs) outputs.push(output);
    if (body.bends) for (const bend of body.bends) bends.push(bend);
    if (body.fits) for (const fit of body.fits) fits.push(fit);
    if (body.relations) for (const relation of body.relations) relations.push(relation);
    for (const [target, additions] of [
      [relationThings, body.relationThings], [relationFrom, body.relationFrom],
    ] as const)
      for (const [index, names] of Object.entries(additions ?? {})) {
        let list = target.get(Number(index));
        if (!list) target.set(Number(index), list = []);
        for (const name of names) list.push(name);
      }
    if (body.copies)
      for (const [name, copies] of Object.entries(body.copies))
        for (const copy of copies) (child(name).copies ??= []).push(copy);
    if (body.childPorts)
      for (const [name, entries] of Object.entries(body.childPorts))
        append(child(name).ports ??= {}, entries, ...path, "childPorts", name);
    if (body.childSites)
      for (const [name, entries] of Object.entries(body.childSites))
        append(child(name).sites ??= {}, entries, ...path, "childSites", name);
    if (body.childHoles)
      for (const [name, holes] of Object.entries(body.childHoles))
        for (const hole of holes) (child(name).holes ??= []).push(hole);
    if (body.childOutlines)
      for (const [name, outline] of Object.entries(body.childOutlines))
        for (const point of outline) (child(name).outline ??= []).push(point);
    if (body.childLoftOutlines)
      for (const [name, knots] of Object.entries(body.childLoftOutlines))
        for (const knot of knots) (child(name).knots ??= []).push(knot);
    if (body.childFormPorts)
      for (const [name, rows] of Object.entries(body.childFormPorts)) {
        const member = child(name);
        member.rows ??= new Map<number, Record<string, Position>>();
        const target = member.rows;
        for (const [row, entries] of Object.entries(rows)) {
          if (!target.has(+row)) target.set(+row, {});
          append(target.get(+row)!, entries, ...path, "childFormPorts", name, +row);
        }
      }
  }, (group: IAutoMoviePartAssembly.IGroup, path, condition) =>
    holdsGroupCondition(condition(group.enabled), producer, path, tell), undefined, debit);
  // A target may be declared after its first contribution. Clone its list
  // once, in declaration order, keeping the authored prefix intact.
  const coverParts = new Map<string, string[]>();
  type Line = NonNullable<IAutoMoviePartAssembly["webs"]>[string]["lines"][number];
  const webLines = new Map<string, Line[]>();
  for (const body of bodies) {
    if (body.coverParts) for (const [name, parts] of Object.entries(body.coverParts)) {
      if (!Object.hasOwn(covers, name)) {
        missingTarget("coverParts", name);
        continue;
      }
      let list = coverParts.get(name);
      if (!list) {
        const target = covers[name]!;
        coverParts.set(name, list = [...target.parts]);
        setOwnProperty(covers, name, { ...target, parts: list });
      }
      for (const part of parts) list.push(part);
    }
    if (body.webLines) for (const [name, lines] of Object.entries(body.webLines)) {
      if (!Object.hasOwn(webs, name)) {
        missingTarget("webLines", name);
        continue;
      }
      let list = webLines.get(name);
      if (!list) {
        const target = webs[name]!;
        webLines.set(name, list = [...target.lines]);
        setOwnProperty(webs, name, { ...target, lines: list });
      }
      for (const line of lines) list.push(line);
    }
  }
  function missingTarget(field: string, name: string): void {
    tell(familyFinding(producer, "reference", ["groups", field, name], name,
      "No matching surface in this assembly.", "Name an active surface of the corresponding kind."));
  }
  for (const [name, drawing] of Object.entries(drawings)) child(name).drawing = drawing;
  // Indices name the assembly's own relations, not the ones that groups add.
  const authored = base.relations?.length ?? 0;
  for (const [index, names] of relationThings) {
    const relation = index >= 0 && index < authored ? relations[index] : undefined;
    if (!relation) missingTarget("relationThings", String(index));
    else relations[index] = { ...relation, things: [...relation.things, ...names] };
  }
  for (const [index, names] of relationFrom) {
    const relation = index >= 0 && index < authored ? relations[index] : undefined;
    if (relation?.type !== "apart") missingTarget("relationFrom", String(index));
    else relations[index] = { ...relation, from: [...relation.from, ...names] };
  }

  for (const [name, changes] of children) {
    const missing = (field: string): void => tell(familyFinding(producer, "reference",
      [field, name], name, "Missing or incompatible child.", "Name a child that supports this field."));
    if (!Object.hasOwn(uses, name)) {
      missing(changes.drawing ? "childDrawings" : "uses");
      continue;
    }
    const use: IAutoMoviePartUse = uses[name]!;
    let part = use.part;
    if (changes.sites || changes.ports) {
      if (part.type === "leaf" || part.type === "frame") {
        const extended = { ...part.ports };
        const surfaces = { ...part.sites };
        append(extended, changes.ports, "childPorts", name);
        append(surfaces, changes.sites, "childSites", name);
        part = { ...part, ports: extended, ...(changes.sites && { sites: surfaces }) };
      } else missing(changes.ports ? "childPorts" : "childSites");
    }
    if (changes.rows) {
      if (part.type === "leaf" && part.form) {
        const rows = [...part.form.rows];
        for (const [index, entries] of changes.rows) {
          const row = rows[index];
          if (!row) {
            missing("childFormPorts");
            continue;
          }
          const extended = { ...row.ports };
          append(extended, entries, "childFormPorts", name, index);
          rows[index] = { ...row, ports: extended };
        }
        part = { ...part, form: { ...part.form, rows } };
      } else missing("childFormPorts");
    }
    if (changes.holes || changes.outline) {
      if (part.type === "leaf" && part.element.shape.type === "extrusion") {
        const shape = part.element.shape;
        part = { ...part, element: { ...part.element, shape: {
          ...shape,
          ...(changes.holes && { holes: [...(shape.holes ?? []), ...changes.holes] }),
          ...(changes.outline && { outer: [...shape.outer, ...changes.outline] }),
        } } };
      } else {
        if (changes.holes) missing("childHoles");
        if (changes.outline) missing("childOutlines");
      }
    }
    if (changes.drawing) {
      if (part.type === "leaf") part = { ...part, drawing: changes.drawing };
      else missing("childDrawings");
    }
    const { knots } = changes;
    if (knots) {
      if (part.type === "leaf" && part.drawing?.type === "loft") {
        const drawing = part.drawing;
        part = { ...part, drawing: {
          ...drawing,
          loops: drawing.loops.map((loop) => ({
            ...loop,
            sections: loop.sections.map((section) => ({
              ...section, outline: [...section.outline, ...knots],
            })),
          })),
        } };
      } else missing("childLoftOutlines");
    }
    setOwnProperty(uses, name, {
      ...use, part,
      ...(changes.copies && { copies: [...(use.copies ?? []), ...changes.copies] }),
    });
  }
  for (const [index, name] of (forwardGroups ?? []).entries()) {
    const use = Object.hasOwn(uses, name) ? uses[name] : undefined;
    const path = ["forwardGroups", index] as const;
    if (use?.part.type !== "assembly" || use.copies || use.course) {
      tell(familyFinding(producer, "reference", path, name,
        "No single direct assembly to forward.", "Name an unrepeated assembly use."));
      continue;
    }
    const source = use.part;
    const expanded = expandChild(source);
    if (!expanded) {
      tell(familyFinding(producer, "cycle", path, name,
        "An assembly forwards its own exports.", "Forward an independent child assembly."));
      continue;
    }
    for (const field of ["ports", "sites", "controls"] as const) {
      const target = field === "ports" ? ports : field === "sites" ? sites : controls;
      for (const [key, entry] of Object.entries(expanded[field] ?? {})) {
        if (Object.hasOwn(source[field] ?? {}, key)) continue;
        forward(target, key, "each" in entry && entry.each === "copy");
      }
    }
    for (const bend of expanded.bends?.slice(source.bends?.length ?? 0) ?? [])
      if (bend.form === "free" && !bend.bend.by) forward(controls, bend.bend.id, true);

    function forward(
      target: Record<string, IAutoMoviePartAssembly.Control>, key: string, each: boolean,
    ): void {
      if (Object.hasOwn(target, key)) {
        const previous = target[key]!;
        if ("use" in previous && previous.use === name && previous.name === key && previous.key === undefined &&
            ("each" in previous && previous.each === "copy") === each) return;
        tell(familyFinding(producer, "duplicate", [...path, key], key,
          "A forwarded member already has this name.", "Give each export a distinct name."));
      } else setOwnProperty<IAutoMoviePartAssembly.Control>(target, key,
        each ? { use: name, name: key, each: "copy" } : { use: name, name: key });
    }
  }
  const rig = expandGroupRig(base.rig, bodies, producer, tell);
  // The compiler snapshots named children and joins in key order. Merge
  // generated keys back into that order before traversing the assembly.
  function ordered<T>(entries: Record<string, T>, original: Readonly<Record<string, T>>): Record<string, T> {
    const keys = Object.keys(entries);
    return keys.length === Object.keys(original).length ? entries :
      Object.fromEntries(keys.sort(compareCodeUnits).map((key) => [key, entries[key]!]));
  }
  return {
    ...base, uses: ordered(uses, base.uses), joins: ordered(joins, base.joins),
    ...(totalKg !== undefined && { totalKg }),
    ...(Object.keys(webs).length && { webs }),
    ...(Object.keys(covers).length && { covers }),
    ...(Object.keys(ports).length && { ports }),
    ...(Object.keys(sites).length && { sites }),
    ...(Object.keys(controls).length && { controls }),
    ...(Object.keys(lines).length && { lines }),
    ...(outputs.length && { outputs }),
    ...(bends.length && { bends }),
    ...(fits.length && { fits }),
    ...(relations.length && { relations }),
    ...(rig && { rig }),
  };
}
