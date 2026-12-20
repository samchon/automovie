import type {
  IAutoMovieAffordance, IAutoMovieCompiledModel, IAutoMovieModel, IAutoMovieModelProducts,
  IAutoMoviePhysicalShape, IAutoMovieTransform,
} from "@automovie/interface";

import { prepareArticulatedRigBinding } from "../articulated-rig/prepareArticulatedRigBinding";
import { admitBodies } from "../entity-admission/admitBodies";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";

export function suppliedModel(
  scene: IAutoMovieModel, runningGear: IModelRecord["runningGear"], digest: (value: unknown) => string,
): IModelRecord {
  const { id, parts, body, materials, entity } = scene;
  const features: IAutoMovieModelProducts.IFeature[] = [];
  const used: Set<string> = new Set();
  const links: Map<string, string> = new Map();
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const joints: IAutoMovieModelProducts.IJoint[] = [];
  const solids: Map<string, IAutoMoviePhysicalShape[]> = new Map();
  const affordances: IAutoMovieAffordance[] = [...(scene.affordances ?? [])];
  for (const part of parts) {
    if (used.has(part.id)) throw new RangeError(`Duplicate supplied part ${part.id}`);
    used.add(part.id);
    features.push({ partId: part.id, source: { path: [part.id] }, cells: [], frame: part.transform ?? identity() });
  }
  const binding = entity && prepareArticulatedRigBinding(entity.rig);
  if (binding && entity) admitBodies(entity.bodies, binding.places);
  const bodies = new Map(entity?.bodies.map((body) => [body.link, body]));
  for (const i of binding?.sheet ?? []) {
    const { bone, parent, joint } = entity!.rig.bones[i]!;
    const rest = binding!.ordered[binding!.places.get(bone)!]!.rest;
    const frame: IAutoMovieTransform = parent ? compose(frames.get(parent)!, rest) : rest;
    frames.set(bone, frame);
    const link = bodies.get(bone);
    const owner: string | null = parent ? links.get(parent) ?? null : null;
    const driver: string | null = joint.type === "fixed" ? owner : bone;
    if (driver) {
      links.set(bone, driver);
      for (const name of link?.parts ?? []) links.set(name, driver);
    }
    const mount = prepareCompose({ position: frame.translation, rotation: frame.rotation });
    for (const shape of link?.shapes ?? []) {
      const key: string = link?.parts.length === 1 ? link.parts[0]! : shape.id;
      const rows: IAutoMoviePhysicalShape[] = solids.get(key) ?? [];
      rows.push({ ...shape, transform: mount(shape.transform) });
      solids.set(key, rows);
    }
    if (joint.type === "fixed") continue;
    const axes: IAutoMovieModelProducts.IAxis[] = [];
    if (joint.type === "spherical") {
      for (const channel of ["flexion", "abduction", "twist"] as const) {
        const range = joint.limit.type === "clinical" && joint.limit.constraint[channel];
        axes.push({ channel, direction: joint.axes[channel], unit: "deg", range:
          joint.locked?.includes(channel) ? [0, 0] : range ? [range.min, range.max] : null });
      }
    } else axes.push({
      channel: "travel", direction: joint.axis, unit: joint.type === "prismatic" ? "m" : "deg",
      range: joint.type === "continuous" ? null : [joint.limit.min, joint.limit.max],
    });
    joints.push({ id: bone, parent: owner, rest: owner ? compose(invertFrame(frames.get(owner)!), frame) : frame,
      kind: joint.type === "prismatic" ? "slider" : joint.type === "spherical" ? "ball" : "hinge",
      parts: link?.parts ?? [], axes });
  }
  for (const site of entity?.sites ?? []) {
    const frame = frames.get(site.link);
    if (!frame) throw new RangeError(`Unknown site link ${site.link}`);
    if (affordances.some((a) => a.id === site.id)) continue;
    const rides: string | undefined = links.get(site.link);
    affordances.push({ ...site.affordance, id: site.id, frame: compose(frame, site.affordance.frame),
      ...(rides ? { rides } : {}) });
  }
  const model: IAutoMovieCompiledModel = {
    id, name: scene.name ?? id, archetype: "supplied-model", parts, materials,
    images: scene.images ?? [], affordances, entity: entity ?? null, properties: null, masses: {},
    cells: new Map(), surfaces: {}, material: null, contact: body?.contact ?? null,
    restitution: body?.restitution ?? null, friction: body?.friction ?? null,
    kineticFriction: body?.kineticFriction ?? null, drag: body?.drag ?? null,
    ...(scene.acoustic ? { acoustic: scene.acoustic } : {}),
    fractures: [], spans: [], stems: scene.stems ?? {}, dimensions: body ? { mass: body.mass } : {},
    provenance: { bands: {}, models: {}, units: body ? { mass: "kg" } : {}, figures: {} },
  };
  const { id: _id, ...content } = scene;
  return { key: digest({ content, runningGear }), scene: { ...scene, affordances }, model, features,
    joints, sites: entity?.sites ?? affordances.map((affordance) => ({ id: affordance.id, link: "root", affordance })),
    links: Object.fromEntries(links), solids: Object.fromEntries(solids), contacts: [],
    moments: {}, ...(runningGear ? { runningGear } : {}) };
}
