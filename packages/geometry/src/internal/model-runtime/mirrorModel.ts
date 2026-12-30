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

const NONE: IModelImages = {
  parts: new Map(),
  contacts: new Map(),
  couplings: new Map(),
  mirrors: [],
};

/** Name the images after expanding rows, before placing or building any solid. */
export function mirrorModel(
  expanded: ReturnType<typeof expandModel>,
  issues: ModelIssues,
): { input: IModelInput; images: IModelImages; path: typeof expanded.path } {
  const { model, path } = expanded;
  if (!model.mirrors?.length) return { input: model, images: NONE, path };
  const parts = new Map<string, IModelImage>();
  const contacts = new Map<string, IModelImage>();
  const links = new Map<string, IModelImage & { source: IAutoMovieModelCoupling }>();
  const mirrors: IModelMirror[] = [];
  const images: IModelImages = { parts, contacts, mirrors, couplings: links };

  const paths = new Map<object, ReturnType<typeof path>>();
  const where = (node: object): ReturnType<typeof path> => paths.get(node) ??
    path(node);
  const rig = model.rig;
  const stated = new Set([
    ...rig?.channels ?? [], ...rig?.shares ?? [], ...rig?.ends ?? [],
    ...rig?.sites ?? [], ...rig?.loose ?? [],
  ].map(({ id }) => id));
  let input = model;
  type Plane = {
    across: "x" | "y" | "z"; at: number; taken: Set<string>;
    mirror: IModelMirror; solids: Map<string, string>; faces: Map<string, string>;
    sources: Map<string, ReturnType<typeof path>>;
    fitted: Set<IAutoMovieModelFit.IDeclared>;
  };
  const planes = new Map<string, Plane>();
  const passes: { plane: Plane; pairs: Map<string, string> }[] = [];
  for (const row of model.mirrors) {
    const { id, across = "x", at = 0 } = row;
    const existing = planes.get(id);
    if (!id || (existing &&
      (existing.across !== across ||
      existing.at !== at))) {
      issues.tell(
        "model.assembly",
        "conflict",
        path(row),
        "A mirror needs one name and one plane.",
        id,
      );
      continue;
    }
    let plane = existing;
    if (!plane) {
      const solids = new Map<string, string>();
      const faces = new Map<string, string>();
      const mirror: IModelMirror = {
        id,
        parts: solids,
        contacts: faces,
        point: { x: 0, y: 0, z: 0, [across]: at },
        normal: { x: 0, y: 0, z: 0, [across]: 1 },
      };
      plane =
        { across, at, mirror, solids, faces, taken: new Set(), sources: new Map(), fitted: new Set() };
      planes.set(id, plane);
      mirrors.push(mirror);
    }
    // Consecutive rows may share a pass. Another plane in between can
    // produce a source for this one, without introducing a new symmetry.
    if (passes.at(-1)?.plane !== plane)
      passes.push({ plane, pairs: new Map() });
    for (const [from, to] of Object.entries(row.pairs)) {
      if (!to || from === to || plane.taken.has(from) || plane.taken.has(to)) {
        issues.tell(
          "model.assembly",
          "duplicate",
          [...path(row), "pairs", from],
          "A mirror exchanges two distinct names once.",
          to,
        );
        continue;
      }
      passes.at(-1)!.pairs.set(from, to);
      plane.taken.add(from).add(to);
      plane.sources.set(from, path(row));
    }
  }
  // Classify in declaration order. Earlier planes can supply a source,
  // while a later row of this plane can name another rider of the same joint.
  const names = new Set(model.parts.map((part) => part.id));
  const places = new Set(
    [...model.joints, ...model.sites].map((node) => node.id),
  );
  const ties = new Set(model.rig?.couplings?.map((node) => node.id));
  const generated = new Map<string, IModelMirror>();
  for (const { plane: { mirror, solids, faces, sources }, pairs } of passes) {
    for (const [from, to] of pairs) {
      if (names.has(from)) {
        solids.set(from, to);
        if (!names.has(to)) parts.set(to, { of: from, mirror });
        names.add(to);
      }
      if (places.has(from)) {
        faces.set(from, to);
        if (!places.has(to)) contacts.set(to, { of: from, mirror });
        places.add(to);
      } else if (stated.has(from) && stated.has(to)) faces.set(from, to);
      if (ties.has(from) && !ties.has(to)) {
        generated.set(to, mirror);
        ties.add(to);
      }
      if (!solids.has(from) && !faces.has(from) && !ties.has(from)) {
        issues.tell(
          "model.assembly",
          "reference",
          [...sources.get(from)!, "pairs", from],
          `No mirror source or complete rig pair for ${from}.`,
          from,
        );
      }
    }
  }
  for (
    const { plane: { across, mirror, solids, faces, fitted }, pairs } of
    passes
  ) {
    const part = (name: string): string => solids.get(name) ?? name;
    const contact = (name: string): string => faces.get(name) ?? name;
    const partIndices: number[] = [];
    const elements = input.parts.flatMap(
      (node, i): IAutoMovieModelElement[] => {
        const index: number = input.partIndices?.[i] ?? i;
        partIndices.push(index);
        const image = pairs.get(node.id);
        if (!image || parts.get(image)?.mirror !== mirror) return [node];
        partIndices.push(index);
        let shape = node.shape;
        if (shape.type === "strut" && shape.clear) {
          const { clear, ...bar } = shape;
          shape = bar;
        }
        return [node, { ...node, id: image, shape }];
      },
    );
    function reflect<T extends { readonly id: string }>(
      nodes: readonly T[], rename: (value: T) => T,
    ): T[] {
      return nodes.flatMap((node): T[] => {
        const image = pairs.get(node.id);
        if (!image || contacts.get(image)?.mirror !== mirror) return [node];
        const copy = { ...rename(node), id: image };
        paths.set(copy, where(node));
        return [node, copy];
      });
    }
    const joints = reflect<IAutoMovieModelJoint>(input.joints, (node) =>
      renameModel(node, MODEL_JOINT_FIELD, part, contact),
    );
    const sites = reflect<IAutoMovieModelSite>(input.sites, (node) =>
      renameModel(node, MODEL_SITE_FIELD, part, contact),
    );
    const fits = input.fits?.flatMap((fit): IAutoMovieModelFit.IDeclared[] => {
      if (fitted.has(fit) ||
        !fit.parts.some((key) => pairs.has(key) && parts.get(part(key))?.mirror === mirror) ||
        fit.parts.some((key) => parts.get(key)?.mirror === mirror))
        return [fit];
      fitted.add(fit);
      const names = fit.parts.map(part);
      // Mirrored element frames reverse their own X to stay right-handed.
      const copy = {
        ...fit, parts: names,
        ...(fit.contact && names[0] !== fit.parts[0] &&
          { contact: { ...fit.contact, x: -fit.contact.x } }),
      };
      paths.set(copy, where(fit));
      return [fit, copy];
    });
    const couplings = input.rig?.couplings?.flatMap(
      (node): IAutoMovieModelCoupling[] => {
        const image = pairs.get(node.id);
        if (!image || generated.get(image) !== mirror) return [node];
        const copy = { ...renameCoupling(node), id: image };
        links.set(image, { of: node.id, mirror, source: node });
        paths.set(copy, where(node));
        return [node, copy];
      },
    );
    function renameCoupling(
      node: IAutoMovieModelCoupling,
    ): IAutoMovieModelCoupling {
      const coord = (key: IAutoMovieRigCoordinate): IAutoMovieRigCoordinate => ({
        ...key,
        of: contact(key.of),
      });
      if (node.type === "latch")
        return { ...node, locked: coord(node.locked), by: coord(node.by) };
      if (node.type === "loop")
        return { ...node, a: contact(node.a), b: contact(node.b) };
      if (node.type === "linkage" && node.along) {
        const renamed = renameModel<IAutoMovieModelRepeat.ICoupling>(
          node,
          MODEL_COUPLING_FIELD,
          part,
          contact,
        );
        if (renamed.type === "linkage")
          return { ...renamed, along: { ...node.along, [across]: 0 - node.along[across] } };
      }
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
