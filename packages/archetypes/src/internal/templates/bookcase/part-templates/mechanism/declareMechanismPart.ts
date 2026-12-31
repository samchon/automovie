import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartOutput,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeRunner } from "../../../../../templates/AutoMovieArchetypeRunner";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { MATERIAL_DENSITIES } from "../../authored-measures/MATERIAL_DENSITIES";
import { sidesAlike } from "../../contact-surfaces/sidesAlike";
import type { IDetailForm } from "../../detail-forms/IDetailForm";
import { dressHasForm } from "../../detail-forms/dressHasForm";
import { asPartUse } from "../asPartUse";
import { placedPort } from "../placedPort";
import { repeatedRow } from "../repeatedRow";
import { statedCounts } from "../statedCounts";
import { travelVariants } from "../travelVariants";
import type { IPartJoint } from "./IPartJoint";
import type { IPartLine } from "./IPartLine";
import type { IPartMechanism } from "./IPartMechanism";
import type { IPartPlace } from "./IPartPlace";
import type { IPartSolid } from "./IPartSolid";
import type { IPartTread } from "./IPartTread";
import { MATERIAL_FINISH } from "./MATERIAL_FINISH";
import { defaultPartDrawing } from "./defaultPartDrawing";

/**
 * Declare a thing whose members are laid in one frame of the whole model at rest.
 *
 * A member keeps the model's frame as its own, so both ports of its joint state the same place,
 * and no position is derived here.
 */
export function declareMechanismPart(
  thing: IPartMechanism,
  runner?: typeof AutoMovieArchetypeRunner.part,
): IAutoMoviePartAssembly {
  const gear: Record<string, NonNullable<AutoMovieArchetypeRunner.IInput["gear"][string]>> = {};
  const mounts = new Map<string, {
    readonly at: IAutoMoviePartRef;
    readonly demand: { readonly mount: string };
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
  }>();
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const variants: IAutoMoviePartAssembly.IVariant[] = [];
  const ports: Record<string, IAutoMoviePartRef | IAutoMoviePartAssembly.ICourseRef> = {};
  const sites: Record<string, IAutoMoviePartRef | IAutoMoviePartAssembly.ICourseRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const contacts: Record<string, Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]>> = {};

  for (const name of Object.keys(thing.members)) {
    frames[name] = {};
    contacts[name] = {};
  }
  frames.body!.base = port({ at: [0, 0, 0], ...thing.base, accepts: "base" });
  ports.base = AutoMovieArchetypePart.ref("body", "base");

  /** Joins what a member carries, by its joint or fixed. */
  const hang = (
    name: string,
    carrier: string,
    by: IPartJoint | Omit<IPartPlace, "accepts">,
    target: IAutoMoviePartRef,
  ): void => {
    const source: IAutoMoviePartRef = AutoMovieArchetypePart.ref(carrier, `${name}Mount`);
    frames[carrier]![source.name] = port(by);
    if (!("type" in by)) {
      joins[name] = AutoMovieArchetypePart.fixed(source, target);
      return;
    }
    const { type, range, home, drive, travel } = by;
    const joint: IAutoMoviePartAxis = {
      type,
      from: source,
      to: target,
      range,
      ...(home === undefined ? {} : { home }),
      ...(drive === undefined ? {} : { drive }),
    };
    if (runner && travel === undefined &&
      (thing.members[name]?.treads || thing.fixtures?.[name]?.tread)) {
      const { from, to, ...axis } = joint;
      // The frame of a wheel member is complete only after its solids and
      // the fittings of its carrier have contributed all of their ports.
      mounts.set(name, { at: from, demand: { mount: to.name }, joint: axis });
      return;
    }
    if (travel === undefined) joins[name] = joint;
    else variants.push(...travelVariants(name, joint, travel));
    controls[name] = { joint: name };
  };

  for (const [name, member] of Object.entries(thing.members)) {
    if (name !== "body") {
      const by = member.joint ?? member.mount ?? { at: [0, 0, 0] as const };
      frames[name]!.root = member.joint === undefined
        ? port({ at: [0, 0, 0], accepts: "base" })
        : port({ at: member.joint.at, turn: member.joint.turn, accepts: "base" });
      hang(name, member.on ?? "body", by, AutoMovieArchetypePart.ref(name, "root"));
    }
    for (const [key, solid] of Object.entries(member.solids ?? {})) {
      const id: string = `${name}-${key}`;
      const drawing =
        solid.yields !== undefined
          ? undefined
          : (thing.drawings?.[id] ??
            solid.drawing ??
            dressed(thing.dress, id, key, solid) ??
            defaultPartDrawing(solid));
      const local: Record<string, IAutoMoviePartLeaf.IPort> = {
        origin: port({ at: solid.origin ?? [0, 0, 0], accepts: "base" }),
        ...solid.ports,
      };
      const localSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
      for (const [site, { at, turn, ...surface }] of Object.entries(solid.sites ?? {})) {
        const mount = placedPort({ at, turn });
        local[site] = mount;
        localSites[site] = { ...surface, frame: mount.frame };
        const ref: IAutoMoviePartRef = AutoMovieArchetypePart.ref(id, site);
        ports[site] = ref;
        sites[site] = ref;
      }
      const solidPart: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape,
          material: solid.material,
          ...MATERIAL_FINISH[solid.material],
          ...(solid.baseColor === undefined ? {} : { baseColor: solid.baseColor }),
          ...(solid.color === undefined ? {} : { color: solid.color }),
          ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
          ...(solid.roughness === undefined ? {} : { roughness: solid.roughness }),
          ...(solid.emissive === undefined ? {} : { emissive: solid.emissive }),
          weight: solid.weight ?? {
            type: "density",
            kgPerM3: MATERIAL_DENSITIES[solid.material],
          },
        },
        ports: local,
        ...(solid.sites === undefined ? {} : { sites: localSites }),
        ...(drawing === undefined ? {} : { drawing }),
        ...(solid.yields === undefined ? {} : { yields: solid.yields }),
      });
      // A solid may share its name with a contact, which has a place of its own.
      const place: string = `solid-${key}`;
      if (solid.course !== undefined) {
        frames[name]![place] = port(solid);
        uses[id] = AutoMovieArchetypePart.use(repeatedRow(key, solidPart, solid.course, []));
        joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, place), AutoMovieArchetypePart.ref(id, "base"));
        continue;
      }
      const leaf = AutoMovieArchetypePart.use(solidPart);
      if (solid.copies === undefined) {
        frames[name]![place] = port(solid);
        uses[id] = leaf;
        joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, place), AutoMovieArchetypePart.ref(id, "origin"));
        continue;
      }
      uses[id] = AutoMovieArchetypePart.repeat(leaf, Object.keys(solid.copies).map((copy) => ({ key: copy })));
      for (const [copy, at] of Object.entries(solid.copies)) {
        frames[name]![`${place}-${copy}`] = port({ at, turn: solid.turn, out: solid.out });
        joins[`${id}-${copy}`] = AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref(name, `${place}-${copy}`),
          AutoMovieArchetypePart.ref(id, "origin", copy),
        );
      }
    }
    for (const [key, { at, turn, ...surface }] of Object.entries(member.sites ?? {})) {
      const mount = placedPort({ at, turn });
      contacts[name]![key] = { ...surface, frame: mount.frame };
      sites[key] = AutoMovieArchetypePart.ref(name, key);
      frames[name]![key] = mount;
      ports[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, place] of Object.entries(member.ports ?? {})) {
      frames[name]![key] = port(place);
      ports[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, { at, turn, ...tread }] of Object.entries(member.treads ?? {})) {
      frames[name]![key] = port({ at, turn });
      bands[key] = rolling(name, AutoMovieArchetypePart.ref(name, key), tread);
    }
  }

  for (const [name, fixture] of Object.entries(thing.fixtures ?? {})) {
    uses[name] = asPartUse(fixture.part);
    hang(name, fixture.on ?? "body", fixture.by, AutoMovieArchetypePart.ref(name, fixture.port ?? "base"));
    for (const [key, own] of Object.entries(fixture.controls ?? {}))
      controls[key] = typeof own === "string" ? AutoMovieArchetypePart.ref(name, own) : { use: name, ...own };
    for (const [key, own] of Object.entries(fixture.sites ?? {}))
      sites[key] = typeof own === "string" ? AutoMovieArchetypePart.ref(name, own) : { use: name, ...own };
    for (const [key, own] of Object.entries(fixture.ports ?? {}))
      ports[key] = typeof own === "string" ? AutoMovieArchetypePart.ref(name, own) : { use: name, ...own };
    for (const [key, own] of Object.entries(fixture.bands ?? {}))
      bands[key] = typeof own === "string" ? AutoMovieArchetypePart.ref(name, own) : { use: name, ...own };
    if (fixture.tread !== undefined) {
      const { port: axle, ...tread } = fixture.tread;
      bands[`${name}Road`] = rolling(name, AutoMovieArchetypePart.ref(name, axle), tread);
    }
  }

  const outputs: IAutoMoviePartOutput[] = [];
  for (const [name, outlet] of Object.entries(thing.outlets ?? {})) {
    const { on = "body", by, flow, speed, falls, material } = outlet;
    // A stand-in, of which only the place and the material are read.
    uses[name] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
          material,
          weight: { type: "drawing" },
        },
        ports: { origin: port({ at: [0, 0, 0], accepts: "base" }) },
      }),
    );
    frames[on]![`${name}Outlet`] = port(outlet);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(on, `${name}Outlet`), AutoMovieArchetypePart.ref(name, "origin"));
    outputs.push({ channel: by, factor: flow, to: { type: "stream", part: name, speed, falls } });
  }

  const lights: Record<string, NonNullable<IAutoMoviePartAssembly["lights"]>[string]> = {};
  for (const [name, { on = "body", light, ...place }] of Object.entries(thing.lights ?? {})) {
    const anchor: string = `light-${name}`;
    frames[on]![anchor] = port(place);
    lights[name] = { ...light, at: AutoMovieArchetypePart.ref(on, anchor) };
  }

  const lines: Record<string, NonNullable<IAutoMoviePartAssembly["lines"]>[string]> = {};
  for (const [name, { from, to, ...rest }] of Object.entries(thing.lines ?? {})) {
    const anchor = (end: IPartLine["from"], key: string): IAutoMoviePartRef => {
      if ("port" in end) return end.port;
      const owner = end.on ?? "body";
      frames[owner]![key] = port({ at: end.at });
      return AutoMovieArchetypePart.ref(owner, key);
    };
    lines[name] = {
      ...rest,
      from: { at: anchor(from, `line-${name}-from`) },
      to: { at: anchor(to, `line-${name}-to`) },
    };
  }

  for (const entry of thing.outputs ?? []) {
    const base = {
      channel: entry.channel,
      factor: entry.factor ?? 1,
      ...(entry.rest === undefined ? {} : { rest: entry.rest }),
    };
    if (entry.type === "look") {
      outputs.push({
        ...base,
        to: {
          type: "look",
          part: `${entry.on ?? "body"}-${entry.solid}`,
          property: entry.property,
        },
      });
    } else {
      outputs.push({
        ...base,
        to: {
          type: "light",
          light: entry.light,
          property: entry.property,
        },
      });
    }
  }

  for (const name of Object.keys(thing.members))
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[name]!, contacts[name]!));
  if (runner) {
    for (const [name, mount] of mounts) gear[name] = { ...mount, part: uses[name]! };
    const running = runner({ base: "body", body: uses.body!, gear });
    Object.assign(uses, running.uses);
    Object.assign(joins, running.joins);
    Object.assign(controls, running.controls);
  }
  for (const { id } of thing.channels ?? []) controls[id] = { channel: id };

  const assembly: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "body",
    ...(thing.groups && {
      groups: thing.groups,
      ...(thing.drawings && {
        childDrawings: Object.fromEntries(Object.entries(thing.drawings).flatMap(([key, drawing]) =>
          drawing === undefined || Object.hasOwn(uses, key) ? [] : [[key, drawing] as const])),
      }),
    }),
    uses,
    joins,
    ports,
    sites,
    controls,
    bands,
    ...(variants.length === 0 ? {} : { variants }),
    rig: {
      ...(thing.channels === undefined ? {} : { channels: thing.channels }),
      ...(thing.couplings === undefined ? {} : { couplings: thing.couplings }),
      ...(thing.pairs === undefined
        ? {}
        : {
            symmetries: sidesAlike(
              thing.pairs,
              "x",
              (thing.opposed ?? []).map((of) => ({ of })),
              thing.offsets,
            ),
          }),
    },
    ...(thing.guides === undefined ? {} : { guides: thing.guides }),
    ...(Object.keys(lights).length === 0 ? {} : { lights }),
    ...(Object.keys(lines).length === 0 ? {} : { lines }),
    ...(outputs.length === 0
      ? {}
      : { outputs: outputs as unknown as NonNullable<IAutoMoviePartAssembly["outputs"]> }),
    ...(thing.totalKg === undefined ? {} : { totalKg: thing.totalKg }),
  });
  return thing.counts === undefined ? assembly : statedCounts(assembly, "body", thing.counts);
}

/** The band by which a joint rolls. */
function rolling(
  joint: string,
  at: IAutoMoviePartRef,
  { radius, width, material }: Omit<IPartTread, "port">,
): NonNullable<IAutoMoviePartAssembly["bands"]>[string] {
  return {
    at,
    axis: { joint },
    coaxialGap: 0,
    coaxialAngle: 0,
    radius,
    interval: [0, width],
    material,
  };
}

function dressed(
  rows: readonly IDetailForm.Row[] | undefined,
  id: string,
  key: string,
  solid: IPartSolid,
): IDetailForm.Dress | undefined {
  if (rows === undefined || solid.opacity === 0) return undefined;
  const row = rows.find(([pattern, dress]) => {
    if (!pattern.test(id) && !pattern.test(key)) return false;
    if (dress.unit === "wall") return false;
    return !dressHasForm(
      dress,
      (form) =>
        form.unit === "wall" ||
        form.type === "edge" ||
        (form.type === "turned" && form.wall === true) ||
        (form.type === "drawn" && form.bored === true),
    );
  });
  return row?.[1];
}

function port({
  at,
  turn,
  out,
  accepts = "support",
  fit,
}: IPartPlace & Pick<IPartSolid, "out">): IAutoMoviePartPort {
  return placedPort({ at, turn: out === undefined ? turn : { out }, accepts, fit });
}
