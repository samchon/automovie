import { IAutoMovieCompiledInstanceSet, IAutoMovieModel, IAutoMovieSubjectDescription } from "@automovie/interface";
import { AutoMovieEngineSubjectMemberSampleLimit } from "../../constants/AutoMovieEngineSubjectMemberSampleLimit";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { instanceAddress } from "../population-runtime/instanceAddress";
import { of } from "../rigid-transforms/transform/of";
import { subjectMaterials } from "../subject-geometry/subjectMaterials";
import { address } from "./address";
import { yaw } from "./yaw";

export function describeInstanceSet(
  set: IAutoMovieCompiledInstanceSet,
  models: ReadonlyMap<string, IAutoMovieModel>,
  space: string | null,
  revision: string,
  memberOffset: number,
): IAutoMovieSubjectDescription {
  const model: string | null = set.lod[0]?.runtimeModel ?? null;
  const subjectAddress: string = address(
    "instance-set",
    set.id,
  );
  const runtime: IAutoMovieModel | undefined =
    model === null ? undefined : models.get(model);
  const offset: number = Math.min(memberOffset, set.count);
  const items: string[] = Array.from(
    {
      length: Math.min(
        set.count - offset,
        AutoMovieEngineSubjectMemberSampleLimit,
      ),
    },
    (_: unknown, index: number): string => instanceAddress(set, offset + index),
  ).sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
  return {
    version: 1,
    revision,
    id: subjectAddress,
    kind: "instance-set",
    semanticKind: set.layout.kind,
    name: set.id,
    prototype: model === null
      ? null
      : address("prototype", model),
    placement: subjectAddress,
    owner: space,
    model,
    space,
    transform: of(
      structuredClone(set.anchor),
      yaw(set.facingDeg),
    ),
    bounds: {
      declared: null,
      content: structuredClone(set.bounds),
      coordinateSpace: "world",
    },
    materials: runtime === undefined ? [] : subjectMaterials(runtime),
    members: {
      total: set.count,
      offset,
      items,
      omitted: set.count - items.length,
    },
  };
}
