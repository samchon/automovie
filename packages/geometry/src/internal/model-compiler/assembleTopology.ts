import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieMotionBranch,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IPartLineSpec } from "../part-model/IPartLineSpec";
import type { IPartWebSpec } from "../part-model/IPartWebSpec";
import { preparePartWebMesh } from "../part-model/preparePartWebMesh";
import { setOwnProperty } from "../part-model/setOwnProperty";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import type { ISubtreePart } from "./ISubtreePart";

type IBodyGroup = NonNullable<IAutoMovieGeometryPartCompiled["bodyGroups"]>[number];

/** Publish each rest cell and its ownership together, preserving feature order across references. */
export function assembleTopology(
  rootTree: {
    readonly rootLink: string;
    readonly lines: readonly IPartLineSpec[];
    readonly webs: readonly IPartWebSpec[];
    readonly bodyGroups?: readonly IBodyGroup[];
    readonly parts: readonly ISubtreePart[];
  },
  linkFramesMap: ReadonlyMap<string, IAutoMovieTransform>,
) {
  // Materialize parts, solids, cells, features and links in model rest coordinates.
  const parts: IAutoMovieModelPart[] = [];
  const solids: Record<string, IAutoMoviePhysicalShape[]> = {};
  const cells: Map<string, IAutoMovieCompiledModel.ICell> = new Map();
  const features: IAutoMovieModelProducts.IFeature[] = [];
  const partLinks: Record<string, string> = {};
  const fixedParts: string[] = [];
  const lineIds =
    rootTree.lines.length || rootTree.webs.length ? new Set<string>() : undefined;
  if (lineIds) {
    for (const { partId } of rootTree.lines) lineIds.add(partId);
    for (const { partId } of rootTree.webs) lineIds.add(partId);
  }
  const partsByLink: Map<string, string[]> = new Map();
  const surfaces: Record<string, string> = {};
  const stems: Record<string, IAutoMovieMotionBranch> = {};

  const mountByLink: Map<
    string,
    ReturnType<typeof prepareCompose>
  > = new Map();
  function publishSolids(item: IBodyGroup, linkFrame: IAutoMovieTransform): void {
    if (!item.solids.length) return;
    if (item.link === rootTree.rootLink) {
      setOwnProperty(solids, item.id, [...item.solids]);
      return;
    }
    let mount = mountByLink.get(item.link);
    if (!mount) {
      mount = prepareCompose({ position: linkFrame.translation, rotation: linkFrame.rotation });
      mountByLink.set(item.link, mount);
    }
    setOwnProperty(
      solids,
      item.id,
      item.solids.map(({ transform, ...shape }) => ({
        ...shape, transform: mount(transform),
      })),
    );
  }
  for (const group of rootTree.bodyGroups ?? []) {
    setOwnProperty(partLinks, group.id, group.link);
    publishSolids(group, linkFramesMap.get(group.link) ?? identity());
  }
  const movedWebs: ReadonlyMap<string, IPartWebSpec> = new Map(
    rootTree.webs.flatMap((web): [string, IPartWebSpec][] =>
      web.moved ? [[web.partId, web]] : []),
  );
  for (const item of rootTree.parts) {
    const linkFrame: IAutoMovieTransform = linkFramesMap.get(item.link) ?? identity();
    // The points of a web are stated in the frame of the model at every pose.
    const web: IPartWebSpec | undefined = movedWebs.get(item.id);
    const restTransform: IAutoMovieTransform =
      web === undefined ? compose(linkFrame, item.frameInLink) : identity();
    const part: IAutoMovieModelPart = {
      id: item.id,
      name: item.name,
      geometry: web === undefined
        ? item.geometry
        : {
            type: "mesh",
            mesh: preparePartWebMesh(web).evaluate(
              (link) => linkFramesMap.get(link) ?? identity(),
            ),
          },
      transform: restTransform,
      material: item.material,
      attachedBone: null,
    };
    parts.push(part);
    setOwnProperty(partLinks, item.id, item.link);
    // A line follows its two anchors, even when drawn in a link's rest frame.
    if (!lineIds?.has(item.id)) {
      if (item.link === rootTree.rootLink) fixedParts.push(item.id);
      const linkList: string[] | undefined = partsByLink.get(item.link);
      if (linkList) linkList.push(item.id);
      else partsByLink.set(item.link, [item.id]);
    }
    if (item.surface !== null) setOwnProperty(surfaces, item.id, item.surface);
    if (item.stem) setOwnProperty(stems, item.id, item.stem);
    if (!item.drawnOnly && item.cell !== null) cells.set(item.id, item.cell);
    if (!item.drawnOnly) publishSolids(item, linkFrame);
    const featurePath: readonly [string, ...string[]] = [
      item.occurrence[0] ?? item.id,
      ...item.occurrence.slice(1),
    ];
    features.push({
      partId: item.id,
      frame: restTransform,
      cells: cells.has(item.id) ? [item.featureIndex] : [],
      source: item.feature === undefined
        ? { path: featurePath }
        : { path: featurePath, feature: item.feature },
    });
  }
  return { parts, solids, cells, features, partLinks, fixedParts, partsByLink, surfaces, stems };
}
