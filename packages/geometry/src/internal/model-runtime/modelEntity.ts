import type {
  IAutoMovieArticulatedRig,
  IAutoMovieCombinePhysicalMassProperties, IAutoMovieEntity,
  IAutoMovieLinkBody, IAutoMovieModelAnchor, IAutoMovieModelProducts,
  IAutoMoviePhysicalShape, IAutoMovieRigSite, IAutoMovieTransform,
} from "@automovie/interface";

import { modelMotionJoint } from "./modelMotionJoint";
import { slotOf } from "../entity-preparation/slotOf";
import { familyFinding } from "../family/familyFinding";
import { combineMassProperties } from "../physical-mass-properties/combineMassProperties";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity } from "../rigid-transforms/transform";
import { multiply } from "../rotation/quaternion";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { NoFloorContact } from "./NoFloorContact";
import { invertFrame } from "./invertFrame";
import type { modelJoints } from "./modelJoints";
import { modelPartName } from "./modelPartName";
import type { placeModel } from "./placeModel";

/** Use the same rest frames and component moments for motion, contact and drawing. */
export function modelEntity(
  input: IModelInput, layout: ReturnType<typeof placeModel>, pieces: readonly IModelPiece[],
  assembly: ReturnType<typeof modelJoints>, moments: IModelRecord["moments"],
  solids: ReadonlyMap<string, readonly IAutoMoviePhysicalShape[]>, restitution: number | null, issues: ModelIssues,
): Pick<IAutoMovieEntity, "sites"> & {
  entity: IAutoMovieEntity | null;
  statedRig: IAutoMovieModelProducts.IStatedRig | null;
} {
  const { joints, frames, owners, affordances } = assembly;
  const root: string = input.entity?.root ?? "root";
  if (frames.has(root) || (input.entity?.root !== undefined && owners.has(root)))
    throw new RangeError(`Entity root ${root} must be fixed and distinct from joint ids`);
  const rest: IAutoMovieTransform = input.entity?.root === undefined ? identity() : layout.anchor({ part: root });
  const local: Map<string, IAutoMovieTransform> = new Map([[root, invertFrame(rest)]]);
  const sites: IAutoMovieEntity["sites"] = [];
  const requested: boolean = !!input.entity || !!input.runningGear || joints.some((joint) => joint.kind === "ball");
  const bones: IAutoMovieArticulatedRig.IBone[] = [{ bone: root, parent: null, rest, joint: { type: "fixed" } }];
  const contacts = new Map(affordances.map((a) => [a.id, a]));
  for (const joint of joints) {
    const frame = frames.get(joint.id)!;
    local.set(joint.id, invertFrame(frame));
    if (requested) bones.push({ bone: joint.id, parent: joint.parent ?? root,
      rest: joint.parent === null && input.entity?.root !== undefined ? compose(local.get(root)!, frame) : joint.rest,
      joint: modelMotionJoint(joint, contacts.get(joint.id)) });
  }
  const entity: IAutoMovieEntity = {
    id: input.id, rig: { id: input.id, bones }, profile: input.entity?.profile ?? null,
    bodies: [], effectors: [], sites, slots: [],
  };
  for (const site of affordances) {
    const link: string = frames.has(site.id) ? site.id : site.rides ?? root;
    const inverse = local.get(link);
    if (!inverse) throw new RangeError(`Missing carrier ${link} of ${site.id}`);
    entity.sites.push({ id: site.id, link, affordance: { ...site, frame: compose(inverse, site.frame) } });
    if (!requested) continue;
    const slot = slotOf(site);
    if (slot) entity.slots.push(slot);
  }
  const stated: IAutoMovieModelProducts.IStatedRig | null = stateRig();
  if (!requested) return { sites, entity: null, statedRig: stated };
  const parents = new Map(bones.map(({ bone, parent }) => [bone, parent]));
  const names: Set<string> = new Set();
  for (const { at, chain, optional, ...spec } of input.entity?.effectors ?? []) {
    if (names.has(spec.id)) throw new RangeError(`Duplicate effector ${spec.id}`);
    names.add(spec.id);
    const link: string = carrier(at);
    let cursor: string | null = link;
    for (let i: number = chain.length - 1; i >= 0; --i) {
      if (cursor !== chain[i] || !cursor) throw new RangeError(`Broken effector chain on ${spec.id}`);
      cursor = parents.get(cursor) ?? null;
    }
    if (spec.swingFold && !chain.includes(spec.swingFold.link))
      throw new RangeError(`Missing fold link for ${spec.id}`);
    let frame: IAutoMovieTransform;
    try {
      frame = within(link, at);
    } catch (error) {
      if (optional && at.touch && error instanceof NoFloorContact) continue;
      throw error;
    }
    entity.effectors.push({ ...spec, link, chain: [...chain],
      contact: { position: frame.translation, rotation: frame.rotation } });
  }
  const driven: Set<string> = new Set();
  const lines = new Set(input.lines.map((line) => line.id));
  const groups: Map<string, string[]> = new Map();
  for (const piece of pieces) {
    const element = piece.element;
    if (lines.has(element.id)) continue;
    if (element.shape.type === "skin") {
      if (owners.has(element.id)) throw new RangeError("A part skin cannot also ride a single joint");
      continue;
    }
    const rate = element.massPer && ("metre" in element.massPer ? element.massPer.metre : element.massPer.squareMetre);
    if (element.share === 0 || element.mass === 0 || element.density === 0 || rate === 0) driven.add(piece.part.id);
    const link = owners.get(piece.part.id) ?? owners.get(piece.element.id) ?? root;
    let group = groups.get(link);
    if (!group) groups.set(link, group = []);
    group.push(piece.part.id);
  }
  for (const { bone } of bones) {
    const parts = groups.get(bone);
    if (!parts) continue;
    const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
    for (const part of parts) if (Object.hasOwn(moments, part)) rows.push(moments[part]!);
    const frame = local.get(bone)!;
    const inverse = { position: frame.translation, rotation: frame.rotation };
    const move = prepareCompose(inverse);
    const shapes: IAutoMoviePhysicalShape[] = [];
    for (const id of parts) for (const shape of solids.get(id) ?? [])
      shapes.push({ ...shape, transform: move(shape.transform) });
    if (!rows.length) {
      if (parts.every((id) => driven.has(id))) entity.bodies.push({ link: bone, parts, shapes, body: null });
      else if (bone !== root || shapes.length) throw new RangeError(`Missing physical mass for link ${bone}`);
      continue;
    }
    const combined = rows.length === 1 ? rows[0]! : combineMassProperties(rows);
    const body: IAutoMovieLinkBody = {
      link: bone, parts, shapes, body: {
        mass: combined.mass, centerOfMass: preparePoint(inverse)(combined.centerOfMass),
        ...(restitution === null ? {} : { restitution }),
      }, inertia: combined.inertia, principal: multiply(frame.rotation, combined.inertiaRotation),
    };
    entity.bodies.push(body);
  }
  return { sites, entity, statedRig: stated };

  /** The link that carries an anchor: the joint of its part, or the root. */
  function carrier(at: IAutoMovieModelAnchor): string {
    const part: string | null = modelPartName(at.part);
    return (part === null ? undefined : owners.get(part)) ?? root;
  }

  /** An anchor at rest in the frame of a link. */
  function within(link: string, at: IAutoMovieModelAnchor): IAutoMovieTransform {
    return compose(local.get(link)!, layout.anchor(at));
  }

  function stateRig(): IAutoMovieModelProducts.IStatedRig | null {
    if (!input.entity?.rig) return null;
    const { sites: declared, ...others } = input.entity.rig;
    if (!declared) return others;
    const placed: IAutoMovieRigSite[] = [];
    const known: Set<string> = new Set();
    for (const [i, { at, ...site }] of declared.entries()) {
      if (known.has(site.id)) {
        issues.errors.push(familyFinding("model.entity", "duplicate", ["entity", "rig", "sites", i, "id"], site.id,
          "Two stated sites have this name.", "Name the site uniquely."));
        continue;
      }
      known.add(site.id);
      try {
        const link: string = carrier(at);
        const frame: IAutoMovieTransform = within(link, at);
        placed.push({ ...site, on: { type: "link", id: link,
          frame: { position: frame.translation, rotation: frame.rotation } } });
      } catch (error) {
        issues.collect(error, "model.entity", ["entity", "rig", "sites", i, "at"]);
      }
    }
    if (issues.errors.length) throw issues;
    return { ...others, sites: placed };
  }
}
