import type {
  IAutoMovieAffordance,
  IAutoMovieModelEntityPoseSample,
  IAutoMovieModelPart,
  IAutoMovieMotionPose,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { TellPose } from "../articulated-rig/TellPose";
import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { preparePlacedEntity } from "../entity-preparation/preparePlacedEntity";
import { prepareLines } from "../model-lines/prepareLines";
import { compose, identity, of } from "../rigid-transforms/transform";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";

/**
 * Apply each carrier's change from rest in model space. Keep world placement separate.
 *
 * Each link stands where the pose asks for it, also beyond the range of its joint, and
 * what the entity does not allow of that is told.
 */
export function prepareEntityPose(
  record: IModelRecord,
): (
  pose: IAutoMovieMotionPose,
  tell: TellPose,
) => IAutoMovieModelEntityPoseSample {
  const entity = record.model.entity;
  if (!entity)
    throw new RangeError("Entity pose requires an articulated entity");
  const placed = preparePlacedEntity(entity);
  const owner: Map<string, string> = new Map();
  for (const body of entity.bodies)
    for (const id of body.parts) owner.set(id, body.link);
  const links: Set<string> = new Set(owner.values());
  const model = record.model;
  const lines = model.spans.length
    ? prepareLines(model.spans, model.parts, model.affordances)
    : undefined;
  const anchors: Map<string, number> = new Map();
  if (lines) {
    const sites: Map<string, IAutoMovieAffordance> = new Map(
      model.affordances.map((site) => [site.id, site]),
    );
    for (const line of model.spans) for (const end of [line.from, line.to]) {
      if (end.type !== "affordance") continue;
      const site: IAutoMovieAffordance | undefined = sites.get(end.affordance);
      if (!site)
        throw new RangeError(`Line ${line.id} is missing entity site ${end.affordance}`);
      // Joint frames ride the parent, while the parts they carry also travel.
      if (site.rides === undefined) continue;
      const index: number | undefined = placed.places.get(site.rides);
      if (index === undefined)
        throw new RangeError(`Line ${line.id} is missing carrier ${site.rides}`);
      anchors.set(site.id, index);
      links.add(site.rides);
    }
  }
  const read = placed.demand([...links]);
  const root = {
    position: { x: 0, y: 0, z: 0 },
    rotation: identity().rotation,
  };
  // The rest is the reference of the changes and no pose that was asked for. A joint whose
  // range does not hold its rest is told by each pose that leaves it there.
  const rest = read({ root, travels: {}, links: {} }, () => {});
  const carriers = [...links].map((id: string) => {
    const index: number = placed.places.get(id)!;
    const frame = rest[index]!;
    return { index, inverse: invertFrame(of(frame.position, frame.rotation)) };
  });
  const rows = record.model.parts.map((part: IAutoMovieModelPart) => {
    const link: string | undefined = owner.get(part.id);
    if (link === undefined) return undefined;
    if (part.geometry.type === "mesh" && part.geometry.mesh.partSkin)
      throw new RangeError(`A part skin cannot also ride ${link}`);
    return placed.places.get(link);
  });
  return (
    pose: IAutoMovieMotionPose,
    tell: TellPose,
  ): IAutoMovieModelEntityPoseSample => {
    const placement: IAutoMovieTransform = place();
    const frames = read(
      { root, travels: pose.travels, links: pose.links },
      tell,
    );
    const changes: IAutoMovieTransform[] = [];
    for (const { index, inverse } of carriers) {
      const frame = frames[index]!;
      changes[index] = compose(of(frame.position, frame.rotation), inverse);
    }
    const parts: IAutoMovieModelPart[] = lines
      ? lines(movePart, moveSite).parts
      : model.parts.map(movePart);
    return { type: "entityPose", placement, parts };

    /** A placement whose turn is none stands at its place without one. */
    function place(): IAutoMovieTransform {
      const { position, rotation } = pose.root;
      const { x, y, z, w } = rotation;
      if (x !== 0 || y !== 0 || z !== 0 || w !== 0)
        return admitRigidTransform(of(position, rotation));
      tell(
        ["root", "rotation"],
        "The rotation of the root has the length 0 and turns nothing.",
        null,
      );
      return admitRigidTransform(of(position, identity().rotation));
    }

    function movePart(
      part: IAutoMovieModelPart,
      i: number,
    ): IAutoMovieModelPart {
      const index: number | undefined = rows[i];
      return index === undefined
        ? part
        : {
            ...part,
            transform: compose(changes[index]!, part.transform ?? identity()),
          };
    }

    function moveSite(site: IAutoMovieAffordance): IAutoMovieAffordance {
      const index: number | undefined = anchors.get(site.id);
      return index === undefined
        ? site
        : { ...site, frame: compose(changes[index]!, site.frame) };
    }
  };
}
