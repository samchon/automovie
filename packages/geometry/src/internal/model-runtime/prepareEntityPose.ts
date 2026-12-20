import type {
  IAutoMovieModelEntityPoseSample, IAutoMovieModelPart, IAutoMovieMotionPose, IAutoMovieTransform,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { preparePlacedEntity } from "../entity-preparation/preparePlacedEntity";
import { compose, identity, of } from "../rigid-transforms/transform";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";

/** Apply each carrier's change from rest in model space. Keep world placement separate. */
export function prepareEntityPose(record: IModelRecord): (pose: IAutoMovieMotionPose) => IAutoMovieModelEntityPoseSample {
  const entity = record.model.entity;
  if (!entity) throw new RangeError("Entity pose requires an articulated entity");
  const placed = preparePlacedEntity(entity);
  const owner: Map<string, string> = new Map();
  for (const body of entity.bodies) for (const id of body.parts) owner.set(id, body.link);
  const links = new Set(owner.values());
  const read = placed.demand([...links]);
  const root = { position: { x: 0, y: 0, z: 0 }, rotation: identity().rotation };
  const rest = read({ root, travels: {}, links: {} });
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
  return (pose: IAutoMovieMotionPose): IAutoMovieModelEntityPoseSample => {
    const placement: IAutoMovieTransform = admitRigidTransform(of(pose.root.position, pose.root.rotation));
    const frames = read({ root, travels: pose.travels, links: pose.links });
    const changes: IAutoMovieTransform[] = [];
    for (const { index, inverse } of carriers) {
      const frame = frames[index]!;
      changes[index] = compose(of(frame.position, frame.rotation), inverse);
    }
    return { type: "entityPose", placement, parts: record.model.parts.map((part, i) => {
      const index: number | undefined = rows[i];
      return index === undefined ? part : { ...part, transform: compose(changes[index]!, part.transform ?? identity()) };
    }) };
  };
}
