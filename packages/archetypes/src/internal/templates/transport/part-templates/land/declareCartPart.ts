import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeRunner } from "../../../../../templates/mechanisms/AutoMovieArchetypeRunner";
import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCart } from "../../support/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../../authored-measures/MATERIAL_DENSITIES";
import { CART_COLORS } from "../../wheeled-carriages/CART_COLORS";
import { CART_HEIGHT_LIMIT } from "../../wheeled-carriages/CART_HEIGHT_LIMIT";
import { CART_UNITS } from "../../wheeled-carriages/CART_UNITS";
import { placedPort } from "../placedPort";
import { repeatedRow } from "../repeatedRow";
import { statedCounts } from "../statedCounts";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { MATERIAL_FINISH } from "../mechanism/MATERIAL_FINISH";
import { defaultPartDrawing } from "../mechanism/defaultPartDrawing";
import { forwarded } from "../mechanism/forwarded";
import { sized } from "../mechanism/sized";
import { spokeCount } from "../mechanism/spokeCount";
import { CART_PART_UNITS } from "./CART_PART_UNITS";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";
import type { ICartPlan } from "./ICartPlan";
import { planNamedCart } from "./planNamedCart";
import { planOwnCart } from "./planOwnCart";

const ANIMAL: ReadonlySet<string> = new Set<AutoMovieArchetypeCart.AnimalDimension>([
  "withersHeight", "withersAhead", "buttockAhead", "tugAhead", "tugX",
  "tugHeight", "terretX", "terretHeight", "draftHeight", "yokeHeight", "yokeGap",
]);

const NAMES = Object.keys(CART_UNITS).filter(
  (name): name is Exclude<AutoMovieArchetypeCart.Dimension, AutoMovieArchetypeCart.AnimalDimension> => !ANIMAL.has(name),
);

function solidLeaf(
  solid: IPartSolid,
  drawing: IAutoMoviePartLeaf["drawing"] | undefined,
): { readonly leaf: IAutoMoviePartLeaf; readonly siteRefs: readonly string[] } {
  const local: Record<string, IAutoMoviePartLeaf.IPort> = {
    origin: placedPort({ at: solid.origin ?? [0, 0, 0], accepts: "base" }),
    ...solid.ports,
  };
  const localSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const siteRefs: string[] = [];
  for (const [site, { at, turn, ...surface }] of Object.entries(solid.sites ?? {})) {
    const mount = placedPort({ at, turn });
    local[site] = mount;
    localSites[site] = { ...surface, frame: mount.frame };
    siteRefs.push(site);
  }
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: solid.shape,
      material: solid.material,
      ...MATERIAL_FINISH[solid.material],
      ...(solid.baseColor === undefined ? {} : { baseColor: solid.baseColor }),
      ...(solid.color === undefined ? {} : { color: solid.color }),
      ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
      ...(solid.roughness === undefined ? {} : { roughness: solid.roughness }),
      ...(solid.emissive === undefined ? {} : { emissive: solid.emissive }),
      weight: solid.weight ?? { type: "density", kgPerM3: MATERIAL_DENSITIES[solid.material] },
    },
    ports: local,
    ...(solid.sites === undefined ? {} : { sites: localSites }),
    ...(drawing === undefined ? {} : { drawing }),
    ...(solid.yields === undefined ? {} : { yields: solid.yields }),
  });
  return { leaf, siteRefs };
}

/**
 * Declare a carrier on its wheels, drawn by animals or by hand, whose only or hind axle lies over
 * the origin and whose front is `+Z`.
 */
export function declareCartPart(
  params: AutoMovieArchetypeCart.INamedPartParams | AutoMovieArchetypeCart.IOwnPartParams,
  runner?: typeof AutoMovieArchetypeRunner.part,
): IAutoMoviePartAssembly {
  const paint: CartPaint = { ...CART_COLORS, ...params.colors };
  const { outfits, sizes, limits, read, choices }: ICartPlan =
    params.kind === "own" ? planOwnCart(params, paint) : planNamedCart(params, paint);
  const stated: Partial<Record<AutoMovieArchetypeCart.Dimension, PartMeasure>> = {};
  for (const name of NAMES) stated[name] = params[name];
  const own = sized<CartName>(sizes, stated);
  const laws: NonNullable<IAutoMovieModelDraw<CartName>["laws"]> = Object.assign(
    {},
    ...outfits.map((outfit) => outfit.laws),
  );
  const allLimits: NonNullable<IAutoMovieModelDraw<CartName>["limits"]> = {
    ...(own.withersHeight === undefined ? {} : { withersHeight: CART_HEIGHT_LIMIT }),
    ...limits,
  };
  const awaited = [...new Set([...read, ...(Object.keys(allLimits) as CartName[])])].filter(
    (name) => own[name] === undefined && laws[name] === undefined,
  );
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const name of awaited) bindings[name] = { dimension: name };
  for (const name of Object.keys(CART_PART_UNITS) as CartName[]) {
    const value = own[name];
    if (value !== undefined) bindings[name] = value;
  }

  const members: Record<string, IPartMember> = {
    body: {
      solids: Object.assign({}, ...outfits.map(({ solids }) => solids)),
      sites: Object.assign({}, ...outfits.map(({ sites }) => sites)),
    },
    ...Object.assign({}, ...outfits.map(({ members: m }) => m)),
  };
  const drawings = params.drawings;
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const contacts: Record<string, Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]>> = {};
  const gear: Record<string, NonNullable<AutoMovieArchetypeRunner.IInput["gear"][string]>> = {};
  const mounts = new Map<string, {
    readonly at: IAutoMoviePartRef;
    readonly demand: { readonly mount: string };
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
  }>();

  for (const name of Object.keys(members)) {
    frames[name] = {};
    contacts[name] = {};
  }
  frames.body!.base = placedPort({ at: [0, 0, 0], accepts: "base" });
  ports.base = AutoMovieArchetypePart.ref("body", "base");

  for (const [name, member] of Object.entries(members)) {
    if (name !== "body") {
      const carrier = member.on ?? "body";
      const by = member.joint ?? member.mount ?? { at: [0, 0, 0] as const };
      const source = AutoMovieArchetypePart.ref(carrier, `${name}Mount`);
      const target = AutoMovieArchetypePart.ref(name, "root");
      frames[carrier]![source.name] = placedPort(by);
      frames[name]!.root = member.joint === undefined
        ? placedPort({ at: [0, 0, 0], accepts: "base" })
        : placedPort({ at: member.joint.at, turn: member.joint.turn, accepts: "base" });
      if (!("type" in by)) {
        joins[name] = AutoMovieArchetypePart.fixed(source, target);
      } else {
        const joint: IAutoMoviePartAxis = {
          type: by.type,
          from: source,
          to: target,
          range: by.range,
          ...(by.home === undefined ? {} : { home: by.home }),
          ...(by.drive === undefined ? {} : { drive: by.drive }),
        };
        if (runner && member.treads) {
          const { from, to, ...axis } = joint;
          mounts.set(name, { at: from, demand: { mount: to.name }, joint: axis });
        } else {
          joins[name] = joint;
        }
        controls[name] = { joint: name };
      }
    }

    for (const [key, solid] of Object.entries(member.solids ?? {})) {
      const id = `${name}-${key}`;
      const drawing = solid.yields !== undefined ? undefined : (drawings?.[id] ?? solid.drawing ?? defaultPartDrawing(solid));
      const { leaf, siteRefs } = solidLeaf(solid, drawing);
      for (const site of siteRefs) {
        const ref = AutoMovieArchetypePart.ref(id, site);
        ports[site] = ref;
        sites[site] = ref;
      }
      const place = `solid-${key}`;
      if (solid.course !== undefined) {
        frames[name]![place] = placedPort({ at: solid.at, turn: solid.out === undefined ? solid.turn : { out: solid.out } });
        uses[id] = AutoMovieArchetypePart.use(repeatedRow(key, leaf, solid.course, []));
        joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, place), AutoMovieArchetypePart.ref(id, "base"));
      } else if (solid.copies !== undefined) {
        uses[id] = AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(leaf), Object.keys(solid.copies).map((copy) => ({ key: copy })));
        for (const [copy, at] of Object.entries(solid.copies)) {
          frames[name]![`${place}-${copy}`] = placedPort({ at, turn: solid.out === undefined ? solid.turn : { out: solid.out } });
          joins[`${id}-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, `${place}-${copy}`), AutoMovieArchetypePart.ref(id, "origin", copy));
        }
      } else {
        frames[name]![place] = placedPort({ at: solid.at, turn: solid.out === undefined ? solid.turn : { out: solid.out } });
        uses[id] = AutoMovieArchetypePart.use(leaf);
        joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, place), AutoMovieArchetypePart.ref(id, "origin"));
      }
    }

    for (const [key, { at, turn, ...surface }] of Object.entries(member.sites ?? {})) {
      const mount = placedPort({ at, turn });
      contacts[name]![key] = { ...surface, frame: mount.frame };
      frames[name]![key] = mount;
      ports[key] = AutoMovieArchetypePart.ref(name, key);
      sites[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, place] of Object.entries(member.ports ?? {})) {
      frames[name]![key] = placedPort(place);
      ports[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, { at, turn, radius, width, material }] of Object.entries(member.treads ?? {})) {
      frames[name]![key] = placedPort({ at, turn });
      bands[key] = {
        at: AutoMovieArchetypePart.ref(name, key),
        axis: { joint: name },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius,
        interval: [0, width],
        material,
      };
    }
  }

  for (const name of Object.keys(members)) {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[name]!, contacts[name]!));
  }
  if (runner) {
    for (const [name, mount] of mounts) gear[name] = { ...mount, part: uses[name]! };
    const running = runner({ base: "body", body: uses.body!, gear });
    Object.assign(uses, running.uses);
    Object.assign(joins, running.joins);
    Object.assign(controls, running.controls);
  }

  const couplings = outfits.flatMap(({ couplings: c = [] }) => c);
  const opposed = outfits.flatMap(({ opposed: o = [] }) => o);
  const pairs = outfits.flatMap(({ pairs: p = [] }) => p);
  const assembled = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    bands,
    rig: {
      ...(couplings.length === 0 ? {} : { couplings }),
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs,
          opposed: opposed.map((of) => ({ of })),
        }),
      ],
    },
    totalKg: CART_SIZE.mass,
  });
  const counted = params.spokes === undefined ? assembled : statedCounts(assembled, "body", { spokes: spokeCount(params.spokes) });

  // Note: uses.drawn is retained because IAutoMoviePartAssembly has no assembly-level `bindings` field.
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(counted, {
        draw: AutoMovieArchetypeDraw.draw({
          family: "cart",
          units: CART_PART_UNITS,
          ...(choices === undefined ? {} : { choices }),
          limits: allLimits,
          laws,
          constraints: outfits.flatMap(({ constraints = [] }) => constraints),
          unseeded: "midpoint",
        }),
        bindings,
      }),
    },
    joins: {},
    ...forwarded("drawn", counted),
  });
}
