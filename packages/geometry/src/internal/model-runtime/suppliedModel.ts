import type {
  IAutoMovieCompiledModel,
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import { admitBodies } from "../entity-admission/admitBodies";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import type { IFoldedEntity } from "./IFoldedEntity";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { foldEntity } from "./foldEntity";
import { statedLaws } from "./statedLaws";

/**
 * Read a model that comes from outside.
 *
 * @param issues Hears of what its entity states about links that it lacks. Without it the
 *   first such statement throws.
 */
export function suppliedModel(
  scene: IAutoMovieModel,
  rigOnly = false,
  issues?: ModelIssues,
  solidsIn: "model" | "entity" = "model",
): IModelRecord {
  const { id, parts, materials } = scene;
  let body = scene.body;
  const features: IAutoMovieModelProducts.IFeature[] = [];
  const used: Set<string> = new Set();
  const links: Map<string, string> = new Map();
  const solids: Map<string, IAutoMoviePhysicalShape[]> = new Map();
  const affordances: IAutoMovieModelPlace[] = [...(scene.affordances ?? [])];
  for (const part of parts) {
    if (used.has(part.id))
      throw new RangeError(`Duplicate supplied part ${part.id}`);
    used.add(part.id);
    features.push({
      partId: part.id,
      source: { path: [part.id] },
      cells: [],
      frame: part.transform ?? identity(),
    });
  }
  const folded: IFoldedEntity | undefined = scene.entity && foldEntity(scene.entity, (
    segments,
    reason,
    value,
  ) => {
    if (!issues) throw new RangeError(reason);
    issues.tell("model.supplied", "reference", ["entity", ...segments], reason, value);
  });
  const entity: IAutoMovieEntity | undefined = folded?.entity;
  const root: string = entity?.root.id ?? "root";
  if (folded) {
    admitBodies(
      scene.entity!.bodies.filter(({ link }) => folded.frames.has(link)),
      folded.frames,
    );
    for (const name of folded.frames.keys()) {
      const link: string = folded.carrier(name)!;
      // An unassigned drawing rides the root even if its id is also
      // the name of a moving link. Explicit body membership wins below.
      if (link !== root && !used.has(name)) links.set(name, link);
    }
    for (
      const { link, parts: own, shapes, body: physical } of
      folded.entity.bodies
    ) {
      const { translation, rotation } = folded.frames.get(link)!;
      const frame = { position: translation, rotation };
      // The bodies of a root without joints are the whole rigid body, in the same rest
      // placement as its solids. Never promote a member that moves.
      if (rigOnly && physical && scene.entity!.joints.length === 0)
        body =
          { ...physical, centerOfMass: physical.centerOfMass && preparePoint(frame)(physical.centerOfMass) };
      if (link !== root) for (const name of own) links.set(name, link);
      // A part import consumes the folded body's link-local solids directly.
      if (solidsIn === "entity") continue;
      const mount = prepareCompose(frame);
      for (const shape of shapes) {
        const key: string = own.length === 1 ? own[0]! : shape.id;
        const rows: IAutoMoviePhysicalShape[] = solids.get(key) ?? [];
        rows.push({ ...shape, transform: mount(shape.transform) });
        solids.set(key, rows);
      }
    }
  }
  if (entity?.sites.length) {
    const named = new Set<string>();
    for (const entry of affordances) named.add(entry.id);
    for (const site of entity.sites) {
      if (named.has(site.id)) continue;
      named.add(site.id);
      const frame: IAutoMovieTransform = folded!.frames.get(site.link)!;
      affordances.push({
        ...site.affordance,
        id: site.id,
        frame: compose(frame, site.affordance.frame),
        ...(site.link !== root ? { rides: site.link } : {}),
      });
    }
  }
  const model: IAutoMovieCompiledModel = {
    id,
    name: scene.name ?? id,
    archetype: "supplied-model",
    parts,
    materials,
    images: scene.images ?? [],
    affordances,
    entity: entity ?? null,
    properties: null,
    masses: {},
    cells: new Map(),
    surfaces: {},
    frictions: {},
    yields: {},
    material: null,
    contact: body?.contact ?? null,
    restitution: body?.restitution ?? null,
    friction: body?.friction ?? null,
    kineticFriction: body?.kineticFriction ?? null,
    drag: body?.drag ?? null,
    ...(scene.acoustic ? { acoustic: scene.acoustic } : {}),
    fractures: [],
    spans: [],
    stems: scene.stems ?? {},
    dimensions: body ? { mass: body.mass } : {},
    provenance: {
      bands: {},
      models: {},
      units: body ? { mass: "kg" } : {},
      figures: {},
    },
  };
  const couplings = scene.entity?.couplings ?? [];
  const ends = folded?.ends ?? [];
  const joints = folded?.joints ?? [];
  const statedRig = couplings.length + ends.length > 0
    ? {
        ...(couplings.length > 0 && { couplings }),
        ...(ends.length > 0 && { ends }),
      }
    : undefined;
  const laws = statedRig ? statedLaws(joints, statedRig) : [];
  return {
    scene: { ...scene, body, affordances },
    model,
    features,
    joints,
    ...(laws.length > 0 && { laws }),
    ...(statedRig && { statedRig }),
    sites: entity?.sites ?? affordances.map((affordance) => ({ id: affordance.id, link: "root", affordance })),
    links: Object.fromEntries(links),
    solids: Object.fromEntries(solids),
    contacts: [],
    moments: {},
    unweighed: parts.map((part) => part.id),
  };
}
