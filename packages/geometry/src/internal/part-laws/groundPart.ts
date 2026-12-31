import type {
  IAutoMovieModelAnchor,
  IAutoMoviePartGround,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "../model-fields/MODEL_ANCHOR_FIELD";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelAnchor } from "../model-runtime/modelAnchor";
import { restExtent } from "../model-runtime/restExtent";
import { bindPartPayload } from "../part-model/bindPartPayload";
import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";
import { compose, identity, of } from "../rigid-transforms/transform";
import type { IPartLawTree } from "./IPartLawTree";
import { prepareLawPaths } from "./prepareLawPaths";

type Part = IPartLawTree.IPart;

/** Project each selected collider once along world Y and centre the anchor in XZ. */
export function groundPart(
  ground: IAutoMoviePartGround,
  path: readonly string[],
  tree: IPartLawTree,
  link: (id: string) => IAutoMovieTransform,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  source: readonly (string | number)[],
  issues: ModelIssues,
): IAutoMovieTransform | undefined {
  const { origin, stands } = ground;
  let index: ReturnType<typeof prepareLawPaths<Part>> | undefined;
  let height: number = 0;
  if (stands) {
    const at = [...source, "stands"];
    const selected: Set<IPartLawTree.IBody> = new Set();
    if (stands === true) {
      for (const part of tree.parts) if (!part.drawnOnly && part.solids.length) selected.add(part);
      for (const group of tree.bodyGroups ?? []) if (group.solids.length) selected.add(group);
    } else {
      for (const [i, name] of stands.entries()) {
        const parts = named(name).filter((part) => !part.drawnOnly && part.solids.length);
        if (!parts.length)
          issues.tell("model.assembly", "reference", [...at, i], "This support has no placed solid.", name);
        for (const part of parts) selected.add(part);
      }
    }
    if (selected.size) {
      const least = issues.attempt("model.assembly", at, () => {
        let low: number = Infinity;
        for (const body of selected) {
          const { translation: position, rotation } = link(body.link);
          for (const solid of body.solids)
            low = Math.min(low, preparePhysicalShapeSpan(solid)({ position, rotation }, { x: 0, y: 1, z: 0 })[0]);
        }
        // The projected support can overflow after link composition.
        if (Math.abs(low) === Infinity) throw new RangeError("Support height exceeds binary64.");
        return low;
      });
      if (least !== undefined) height = least;
    } else if (stands === true || !stands.length)
      issues.tell("model.assembly", "missing", at, "Grounding requires at least one support solid.");
  }
  const anchor = origin && issues.attempt("model.assembly", [...source, "origin"], () =>
    resolve(bindPartPayload<IAutoMovieModelAnchor>(origin, values, units, {}, undefined, MODEL_ANCHOR_FIELD)));
  if (!height && !anchor?.x && !anchor?.z) return undefined;
  return of({ x: -(anchor?.x ?? 0) || 0, y: -height || 0, z: -(anchor?.z ?? 0) || 0 }, identity().rotation);

  function named(name: string | readonly string[]): readonly Part[] {
    index ??= prepareLawPaths(tree.parts, (part) => part.occurrence);
    return index(path, name);
  }

  function resolve(anchor: IAutoMovieModelAnchor): IAutoMovieVector3 {
    const name = typeof anchor.part === "string" ? anchor.part : anchor.part?.path.join("/");
    const feature = typeof anchor.part === "object" && anchor.part ? anchor.part.feature : undefined;
    let rows = anchor.part === null ? tree.parts
      : named(typeof anchor.part === "string" ? anchor.part : anchor.part.path);
    if (name !== undefined && !rows.length) throw new RangeError(`Missing ground anchor ${name}.`);
    if (anchor.copy === "first" || anchor.copy === "last") {
      const chosen = anchor.copy === "first" ? rows[0] : rows.at(-1);
      const index = path.length;
      rows = rows.filter((row) => row.occurrence[index] === chosen?.occurrence[index]);
    }
    const parts = feature === undefined ? rows : rows.filter((part) => part.feature === feature);
    if (feature !== undefined && !parts.length) throw new RangeError(`Missing feature ${feature}.`);
    const contact = (id: string): IAutoMovieTransform => {
      const site = tree.sites.get(id) ?? tree.ports.get(id);
      if (site) return compose(link(site.link), site.frame);
      return link(id);
    };
    const measure = (id: string): number => {
      if (!Object.hasOwn(values, id)) throw new RangeError(`Missing solved dimension ${id}.`);
      return values[id]!;
    };
    const frame = (part: Part): IAutoMovieTransform => compose(link(part.link), part.frameInLink);
    let occurrences: Map<string, IPartLawTree.IOccurrence> | undefined;
    const occurrenceFrame = (part: Part): IAutoMovieTransform => {
      occurrences ??= new Map(tree.occurrences.map((row) => [JSON.stringify(row.path), row]));
      const occurrence = occurrences.get(JSON.stringify(part.occurrence));
      return occurrence ? compose(link(occurrence.link), occurrence.frameInLink) : frame(part);
    };
    const placed = (id: string): IModelPlacement => {
      const members = id === name ? parts : named(id);
      const head = members[0];
      if (!head?.lawShape || !head.lawForm) throw new RangeError(`Missing generating shape for ${id}.`);
      const base = id === "." ? identity() : occurrenceFrame(head);
      const back = invertFrame(base);
      return {
        element: { id, shape: head.lawShape },
        frame: base,
        forms: members.map((member) => {
          if (!member.lawForm) throw new RangeError(`Missing form for ${id}.`);
          return { ...member.lawForm, geometry: member.geometry, frame: compose(back, frame(member)) };
        }),
      };
    };
    if (anchor.station || anchor.cast || anchor.nearest || anchor.limb || anchor.farthest ||
        anchor.touch || Object.values(anchor.align ?? {}).includes("centroid") ||
        (anchor.align && name && parts.every((part) => part.lawShape && part.lawForm))) {
      return modelAnchor({ ...anchor, part: name ?? null }, placed, contact,
        () => [placed(".")],
        undefined, undefined, undefined, measure).translation;
    }
    const head = parts[0];
    const at = anchor.contact !== undefined ? contact(anchor.contact)
      : name === undefined || name === "." || !head ? identity()
        : feature === undefined ? occurrenceFrame(head) : frame(head);
    let start = at;
    if (anchor.align) {
      const back = invertFrame(at);
      const { min, max } = restExtent(parts.map((part) => ({
        geometry: part.geometry, transform: compose(back, frame(part)),
      })));
      const offset: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const key of ["x", "y", "z"] as const) {
        const mode = anchor.align[key];
        if (!mode) continue;
        const share = typeof mode === "object" ? mode.share : mode === "min" ? 0 : mode === "max" ? 1 : 0.5;
        if (share < 0 || share > 1) throw new RangeError("An anchor share must lie in [0, 1].");
        offset[key] = (1 - share) * min[key] + share * max[key];
      }
      start = compose(at, of(offset, identity().rotation));
    }
    const { align: _align, contact: _contact, ...remaining } = anchor;
    return modelAnchor({ ...remaining, part: null }, placed, contact, () => [],
      () => start, undefined, undefined, measure).translation;
  }
}
