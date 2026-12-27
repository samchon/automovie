import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

import { MODEL_COUPLING_FIELD } from "../model-fields/MODEL_COUPLING_FIELD";
import { MODEL_JOINT_FIELD } from "../model-fields/MODEL_JOINT_FIELD";
import { MODEL_SITE_FIELD } from "../model-fields/MODEL_SITE_FIELD";
import type { IModelImage } from "./IModelImage";
import type { IModelImages } from "./IModelImages";
import type { IModelInput } from "./IModelInput";
import type { IModelMirror } from "./IModelMirror";
import type { ModelIssues } from "./ModelIssues";
import type { expandModel } from "./expandModel";
import { renameModel } from "./renameModel";

const NONE: IModelImages = { parts: new Map(), contacts: new Map(), couplings: new Map(), mirrors: [] };

/** Name the images after expanding rows, before placing or building any solid. */
export function mirrorModel(
  expanded: ReturnType<typeof expandModel>,
  issues: ModelIssues,
): { input: IModelInput; images: IModelImages; path: typeof expanded.path } {
  const { model, path } = expanded;
  if (!model.mirrors?.length) return { input: model, images: NONE, path };
  const parts = new Map<string, IModelImage>();
  const contacts = new Map<string, IModelImage>();
  const links = new Map<string, IModelImage>();
  const mirrors: IModelMirror[] = [];
  const images: IModelImages = { parts, contacts, mirrors, couplings: links };

  const paths = new Map<object, ReturnType<typeof path>>();
  const where = (node: object): ReturnType<typeof path> => paths.get(node) ?? path(node);
  const rig = model.rig;
  const stated = new Set([
    ...rig?.channels ?? [], ...rig?.shares ?? [], ...rig?.ends ?? [],
    ...rig?.sites ?? [], ...rig?.loose ?? [],
  ].map(({ id }) => id));
  let input = model;
  const planes = new Map<string, {
    across: string; at: number; pairs: Map<string, string>; taken: Set<string>;
    sources: Map<string, ReturnType<typeof path>>;
  }>();
  for (const row of model.mirrors) {
    const { id, across = "x", at = 0 } = row;
    const existing = planes.get(id);
    if (!id || (existing && (existing.across !== across || existing.at !== at))) {
      issues.tell("model.assembly", "conflict", path(row), "A mirror needs one name and one plane.", id);
      continue;
    }
    const plane = existing ?? {
      across, at, pairs: new Map<string, string>(), taken: new Set<string>(),
      sources: new Map<string, ReturnType<typeof path>>(),
    };
    planes.set(id, plane);
    for (const [from, to] of Object.entries(row.pairs)) {
      if (!to || from === to || plane.taken.has(from) || plane.taken.has(to)) {
        issues.tell("model.assembly", "duplicate", [...path(row), "pairs", from],
          "A mirror exchanges two distinct names once.", to);
        continue;
      }
      plane.pairs.set(from, to);
      plane.taken.add(from).add(to);
      plane.sources.set(from, path(row));
    }
  }
  for (const [id, { across, at, pairs, sources }] of planes) {
    const names = new Set(input.parts.map((part) => part.id));
    const places = new Set([...input.joints, ...input.sites].map((node) => node.id));
    const ties = new Set(input.rig?.couplings?.map((node) => node.id));
    const solids = new Map<string, string>();
    const faces = new Map<string, string>();
    const mirror: IModelMirror = {
      id, parts: solids, contacts: faces,
      point: { x: 0, y: 0, z: 0, [across]: at },
      normal: { x: 0, y: 0, z: 0, [across]: 1 },
    };
    const aliases = new Map<string, string>();
    for (const [from, to] of pairs) {
      if (names.has(from)) {
        solids.set(from, to);
        if (!names.has(to)) parts.set(to, { of: from, mirror });
      }
      if (places.has(from)) {
        faces.set(from, to);
        if (!places.has(to)) contacts.set(to, { of: from, mirror });
      } else if (stated.has(from) && stated.has(to)) faces.set(from, to);
      if (ties.has(from) && !ties.has(to)) aliases.set(from, to);
      if (!solids.has(from) && !faces.has(from) && !ties.has(from)) {
        issues.tell("model.assembly", "reference", [...sources.get(from)!, "pairs", from],
          `No mirror source or complete rig pair for ${from}.`, from);
      }
    }
    mirrors.push(mirror);
    const part = (name: string): string => solids.get(name) ?? name;
    const contact = (name: string): string => faces.get(name) ?? name;
    const partIndices: number[] = [];
    const elements = input.parts.flatMap((node, i): IAutoMovieModelElement[] => {
      const index: number = input.partIndices?.[i] ?? i;
      partIndices.push(index);
      const image = solids.get(node.id);
      if (!image || names.has(image)) return [node];
      partIndices.push(index);
      let shape = node.shape;
      if (shape.type === "strut" && shape.clear) {
        const { clear, ...bar } = shape;
        shape = bar;
      }
      return [node, { ...node, id: image, shape }];
    });
    function reflect<T extends { readonly id: string }>(
      nodes: readonly T[], rename: (value: T) => T,
    ): T[] {
      return nodes.flatMap((node): T[] => {
        const image = faces.get(node.id);
        if (!image || places.has(image)) return [node];
        const copy = { ...rename(node), id: image };
        paths.set(copy, where(node));
        return [node, copy];
      });
    }
    const joints = reflect<IAutoMovieModelJoint>(input.joints,
      (node) => renameModel(node, MODEL_JOINT_FIELD, part, contact));
    const sites = reflect<IAutoMovieModelSite>(input.sites,
      (node) => renameModel(node, MODEL_SITE_FIELD, part, contact));
    const fits = input.fits?.flatMap((fit): IAutoMovieModelFit[] => {
      if (!fit.parts.some((key) => parts.get(part(key))?.mirror === mirror) ||
        fit.parts.some((key) => parts.get(key)?.mirror === mirror))
        return [fit];
      const copy = { ...fit, parts: fit.parts.map(part) };
      paths.set(copy, where(fit));
      return [fit, copy];
    });
    const couplings = input.rig?.couplings?.flatMap((node): IAutoMovieModelCoupling[] => {
      const image = aliases.get(node.id);
      if (!image) return [node];
      const copy = { ...renameCoupling(node), id: image };
      links.set(image, { of: node.id, mirror });
      paths.set(copy, where(node));
      return [node, copy];
    });
    function renameCoupling(node: IAutoMovieModelCoupling): IAutoMovieModelCoupling {
      const coord = (key: IAutoMovieRigCoordinate): IAutoMovieRigCoordinate => ({ ...key, of: contact(key.of) });
      if (node.type === "latch") return { ...node, locked: coord(node.locked), by: coord(node.by) };
      if (node.type === "loop") return { ...node, a: contact(node.a), b: contact(node.b) };
      if (node.type !== "rod" && node.type !== "swing")
        return renameModel<IAutoMovieModelRepeat.ICoupling>(node, MODEL_COUPLING_FIELD, part, contact);
      const conditions = node.while && {
        while: node.while.map((row) => ({ ...row, coordinate: coord(row.coordinate) })),
      };
      const follower = coord(node.follower);
      return node.type === "rod"
        ? { ...node, ...conditions, follower, leader: coord(node.leader) }
        : { ...node, ...conditions, follower, ball: contact(node.ball) };
    }
    input = {
      ...input, parts: elements, partIndices, sites, joints,
      ...(fits && { fits }),
      ...(couplings && { rig: { ...input.rig, couplings } }),
    };
  }
  return { input, images, path: where };
}
