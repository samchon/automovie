import type {
  IAutoMovieArticulatedRig,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieEntity,
  IAutoMovieLinkBody,
  IAutoMovieModelAnchor,
  IAutoMovieModelProducts,
  IAutoMovieModelRig,
  IAutoMoviePhysicalShape,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { slotOf } from "../entity-preparation/slotOf";
import { combineMassProperties } from "../physical-mass-properties/combineMassProperties";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity } from "../rigid-transforms/transform";
import { multiply } from "../rotation/quaternion";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import type { INestedRig } from "./INestedRig";
import type { ModelIssues } from "./ModelIssues";
import { NoFloorContact } from "./NoFloorContact";
import { invertFrame } from "./invertFrame";
import { joinStatedRigs } from "./joinStatedRigs";
import { modelFormings } from "./modelFormings";
import type { modelJoints } from "./modelJoints";
import { modelMotionJoint } from "./modelMotionJoint";
import { modelPartName } from "./modelPartName";
import { nestStatedRig } from "./nestStatedRig";
import type { placeModel } from "./placeModel";

/**
 * Use the same rest frames and component moments for motion, contact and drawing. A link,
 * an effector or a site that cannot be read is told, and the entity is made of the rest.
 *
 * @param nested What the models that stand in this one state for their rigs.
 */
export function modelEntity(
  input: IModelInput, layout: ReturnType<typeof placeModel>, pieces: readonly IModelPiece[],
  assembly: ReturnType<typeof modelJoints>, moments: IModelRecord["moments"],
  solids: ReadonlyMap<string, readonly IAutoMoviePhysicalShape[]>, restitution: number | null, issues: ModelIssues,
  nested: readonly INestedRig[] = [],
): Pick<IAutoMovieEntity, "sites"> & {
  entity: IAutoMovieEntity | null;
  statedRig: IAutoMovieModelProducts.IStatedRig | null;
} {
  const { joints, frames, owners, affordances } = assembly;
  const stem: string | undefined = input.entity?.root;
  let root: string = stem ?? "root";
  if (frames.has(root) || (stem !== undefined && owners.has(root)))
    issues.tell("model.entity", "unsupported", ["entity", "root"],
      `Entity root ${root} must be fixed and distinct from joint ids`, root);
  while (frames.has(root)) root = "#" + root;
  const stated: IAutoMovieTransform | undefined = stem === undefined
    ? undefined
    : issues.attempt("model.entity", ["entity", "root"], () =>
        layout.anchor({ part: stem }),
      );
  const rest: IAutoMovieTransform = stated ?? identity();
  const local: Map<string, IAutoMovieTransform> = new Map([
    [root, invertFrame(rest)],
  ]);
  const sites: IAutoMovieEntity["sites"] = [];
  const requested: boolean = !!input.entity ||
    !!input.runningGear ||
    joints.some((
    joint,
  ) => joint.kind === "ball");
  const bones: IAutoMovieArticulatedRig.IBone[] = [
    { bone: root, parent: null, rest, joint: { type: "fixed" } },
  ];
  const contacts = new Map(affordances.map((a) => [a.id, a]));
  for (const joint of joints) {
    const frame = frames.get(joint.id)!;
    local.set(joint.id, invertFrame(frame));
    if (requested) bones.push({ bone: joint.id, parent: joint.parent ?? root,
      rest: joint.parent === null && stated ? compose(local.get(root)!, frame) : joint.rest,
      joint: modelMotionJoint(joint, contacts.get(joint.id)) });
  }
  const entity: IAutoMovieEntity = {
    id: input.id,
    rig: { id: input.id, bones },
    profile: input.entity?.profile ?? null,
    bodies: [],
    effectors: [],
    sites,
    slots: [],
  };
  for (const site of affordances) {
    const link: string = frames.has(site.id) ? site.id : (site.rides ?? root);
    const inverse = local.get(link);
    if (!inverse) throw new RangeError(`Missing carrier ${link} of ${site.id}`);
    entity.sites.push({
      id: site.id,
      link,
      affordance: { ...site, frame: compose(inverse, site.frame) },
    });
    if (!requested) continue;
    const slot = slotOf(site);
    if (slot) entity.slots.push(slot);
  }
  const statedRig: IAutoMovieModelProducts.IStatedRig | null = joinStatedRigs([
    ...nested.map((one) => {
      const link: string = one.owner ?? root;
      return nestStatedRig(one, link, rigid(compose(local.get(link)!, one.frame)),
        rigid(compose(local.get(root)!, one.frame)));
    }),
    ...(assembly.ties.length ? [{ couplings: assembly.ties }] : []),
    ...(input.formings?.length ? [modelFormings(input.formings)] : []),
    ...(input.rig || input.entity?.rig ? [stateRig({ ...input.entity?.rig, ...input.rig })] : []),
  ]);
  if (!requested) return { sites, entity: null, statedRig };
  const parents = new Map(bones.map(({ bone, parent }) => [bone, parent]));
  const names: Set<string> = new Set();
  for (
    const [i, { at, chain, optional, ...spec }] of
    (input.entity?.effectors ?? []).entries()
  )
    issues.attempt("model.entity", ["entity", "effectors", i], () => {
      if (names.has(spec.id))
        throw new RangeError(`Duplicate effector ${spec.id}`);
      names.add(spec.id);
      const link: string = carrier(at);
      let cursor: string | null = link;
      for (let k: number = chain.length - 1; k >= 0; --k) {
        if (cursor !== chain[k] || !cursor)
          throw new RangeError(`Broken effector chain on ${spec.id}`);
        cursor = parents.get(cursor) ?? null;
      }
      if (spec.swingFold && !chain.includes(spec.swingFold.link))
        throw new RangeError(`Missing fold link for ${spec.id}`);
      let frame: IAutoMovieTransform;
      try {
        frame = within(link, at);
      } catch (error) {
        if (optional && at.touch && error instanceof NoFloorContact) return;
        throw error;
      }
      entity.effectors.push({ ...spec, link, chain: [...chain],
        contact: { position: frame.translation, rotation: frame.rotation } });
    });
  const driven: Set<string> = new Set();
  const lines = new Set(input.lines.map((line) => line.id));
  const groups: Map<string, string[]> = new Map();
  for (const piece of pieces) {
    const element = piece.element;
    if (lines.has(element.id)) continue;
    if (element.shape.type === "skin") {
      if (owners.has(element.id)) issues.tell("model.entity", "unsupported", layout.partPath(element.id),
        "A part skin cannot also ride a single joint", element.id);
      continue;
    }
    const rate = element.massPer &&
      ("metre" in element.massPer ? element.massPer.metre : element.massPer.squareMetre);
    if (
      element.share === 0 ||
      element.mass === 0 ||
      element.density === 0 ||
      rate === 0
    )
      driven.add(piece.part.id);
    const link = owners.get(piece.part.id) ??
      owners.get(piece.element.id) ??
      root;
    let group = groups.get(link);
    if (!group) groups.set(link, group = []);
    group.push(piece.part.id);
  }
  for (const { bone } of bones) {
    const parts = groups.get(bone);
    if (!parts) continue;
    const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
    for (const part of parts)
      if (Object.hasOwn(moments, part)) rows.push(moments[part]!);
    const frame = local.get(bone)!;
    const inverse = { position: frame.translation, rotation: frame.rotation };
    const move = prepareCompose(inverse);
    const shapes: IAutoMoviePhysicalShape[] = [];
    for (const id of parts) for (const shape of solids.get(id) ?? [])
      shapes.push({ ...shape, transform: move(shape.transform) });
    if (!rows.length) {
      const still: boolean = parts.every((id) => driven.has(id));
      if (!still && bone === root && !shapes.length) continue;
      // What took the mass away is told already where the parts lost theirs.
      if (!still && !input.unweighed && !issues.errors.some(({ producer }) =>
        producer === "model.mass" || producer === "model.material"))
        issues.tell("model.entity", "reference", ["physics"], `Missing physical mass for link ${bone}`, bone);
      entity.bodies.push({ link: bone, parts, shapes, body: null });
      continue;
    }
    const combined = rows.length === 1 ? rows[0]! : combineMassProperties(rows);
    const body: IAutoMovieLinkBody = {
      link: bone,
      parts,
      shapes,
      body: {
        mass: combined.mass,
        centerOfMass: preparePoint(inverse)(combined.centerOfMass),
        ...(restitution === null ? {} : { restitution }),
      },
      inertia: combined.inertia,
      principal: multiply(frame.rotation, combined.inertiaRotation),
    };
    entity.bodies.push(body);
  }
  return { sites, entity, statedRig };

  /** The link that carries an anchor: the joint of its part, or the root. */
  function carrier(at: IAutoMovieModelAnchor): string {
    const part: string | null = modelPartName(at.part);
    return (part === null ? undefined : owners.get(part)) ?? root;
  }

  /** An anchor at rest in the frame of a link. */
  function within(
    link: string,
    at: IAutoMovieModelAnchor,
  ): IAutoMovieTransform {
    return compose(local.get(link)!, layout.anchor(at));
  }

  /** What the model states itself, each member by its own `rig` before that of its entity. */
  function stateRig(
    { sites: declared, ...others }: IAutoMovieModelRig,
  ): IAutoMovieModelProducts.IStatedRig {
    if (!declared) return others;
    const path: readonly string[] = input.rig?.sites
      ? ["rig", "sites"]
      : ["entity", "rig", "sites"];
    const placed: IAutoMovieRigSite[] = [];
    const known: Set<string> = new Set();
    for (const [i, { at, ...site }] of declared.entries()) {
      if (known.has(site.id)) {
        issues.tell(
          "model.entity",
          "duplicate",
          [...path, i, "id"],
          "Two stated sites have this name.",
          site.id,
        );
        continue;
      }
      known.add(site.id);
      try {
        const link: string = carrier(at);
        const frame: IAutoMovieTransform = within(link, at);
        placed.push({
          ...site,
          on: {
            type: "link",
            id: link,
            frame: { position: frame.translation, rotation: frame.rotation },
          },
        });
      } catch (error) {
        issues.collect(error, "model.entity", [...path, i, "at"]);
      }
    }
    return { ...others, sites: placed };
  }
}

function rigid(
  { translation, rotation }: IAutoMovieTransform,
): IAutoMovieRigidTransform {
  return { position: translation, rotation };
}
