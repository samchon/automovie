import {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceSlot,
  IAutoMovieModel,
  IAutoMovieSubjectDescription,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareInstanceSlot } from "../population-runtime/prepareInstanceSlot";
import { normalize } from "../rotation/quaternion/normalize";
import { subjectMaterials } from "../subject-geometry/subjectMaterials";
import { subjectPlacedBounds } from "../subject-geometry/subjectPlacedBounds";
import { address } from "./address";
import { yaw } from "./yaw";

export function describeInstance(
  set: IAutoMovieCompiledInstanceSet,
  slot: number,
  models: ReadonlyMap<string, IAutoMovieModel>,
  space: string | null,
  revision: string,
  points: (model: IAutoMovieModel) => readonly IAutoMovieVector3[],
): IAutoMovieSubjectDescription {
  const member: IAutoMovieInstanceSlot = prepareInstanceSlot(set)(slot);
  const prototype: string = member.prototype ?? "default";
  const choice: IAutoMovieCompiledInstancePrototype | undefined =
    set.prototypes?.find(
      (entry: IAutoMovieCompiledInstancePrototype): boolean =>
        entry.id === prototype,
    );
  const model: string | null =
    (choice?.lod ?? set.lod)[0]?.runtimeModel ?? null;
  const transform: IAutoMovieTransform = {
    translation: member.position,
    rotation:
      member.rotation ??
      normalize(
        yaw(set.facingDeg),
      ),
    scale: member.scale3 ?? {
      x: member.scale,
      y: member.scale,
      z: member.scale,
    },
  };
  const runtime: IAutoMovieModel | undefined =
    model === null ? undefined : models.get(model);
  return {
    version: 1,
    revision,
    id: member.node,
    kind: "instance",
    semanticKind: prototype,
    name: member.node,
    prototype: model === null ? null : address("prototype", model),
    placement: member.node,
    owner: address("instance-set", set.id),
    model,
    space,
    transform,
    bounds: {
      declared: null,
      content:
        runtime === undefined
          ? null
          : subjectPlacedBounds(points(runtime), transform),
      coordinateSpace: "world",
    },
    materials: runtime === undefined ? [] : subjectMaterials(runtime),
    members: { total: 0, offset: 0, items: [], omitted: 0 },
  };
}
