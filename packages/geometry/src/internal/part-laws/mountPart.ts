import type {
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartMount,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartInput } from "../../model/IAutoMovieGeometryPartInput";
import type { IClearanceMember } from "../model-clearance/IClearanceMember";
import type { IClearanceSolid } from "../model-clearance/IClearanceSolid";
import { clearanceShift } from "../model-clearance/clearanceShift";
import { clearanceSolid } from "../model-clearance/clearanceSolid";
import { MODEL_PLACE } from "../model-fields/MODEL_PLACE";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { prepareMountFrame } from "../model-runtime/prepareMountFrame";
import { bindPartPayload } from "../part-model/bindPartPayload";
import { partFrameToTransform } from "../part-model/partFrameToTransform";
import { compose, identity } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3";
import type { IPartLawTree } from "./IPartLawTree";
import { prepareLawPaths } from "./prepareLawPaths";

/** Keep the stated mount when settling has no supporting contact. */
export function mountPart(
  attach: IAutoMoviePartMount,
  carrier: IAutoMovieGeometryPartInput["resolveCarrier"],
  shift: IAutoMovieTransform | undefined,
  tree: IPartLawTree,
  link: (id: string) => IAutoMovieTransform,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  source: readonly (string | number)[],
  issues: ModelIssues,
): IAutoMovieTransform | undefined {
  const frame = partFrameToTransform(
    bindPartPayload<IAutoMoviePartDeclaredFrame>(attach.frame, values, units),
    "attachment",
  );
  const products = carrier?.(attach, source);
  if (!products) {
    issues.tell("model.attachment", "reference", [...source, "wearer"], "Missing carrier.", attach.wearer.id);
    return shift;
  }
  const resolve = "carrier" in products
    ? prepareMountFrame(products.carrier.bones ?? [], [])
    : prepareMountFrame(products.joints, products.affordances);
  const target = resolve(
    { id: attach.id, target: attach.target, frame: identity() },
    "carrier" in products && attach.target === "site" ? products.carrier.site ?? undefined : undefined,
  );
  const mounted = compose(target, frame);
  const at = shift ? compose(mounted, shift) : mounted;
  const { clear } = attach;
  if (!clear) return at;
  const path = [...source, "clear"];
  return issues.attempt("model.attachment", path, () => {
    const { parts, toward, gap } = bindPartPayload<IAutoMoviePartMount.IClear>(
      clear, values, units, {}, undefined,
      { fields: { gap: MODEL_PLACE.metres, toward: { list: MODEL_PLACE.ratio } } },
    );
    if (!parts.length || gap < 0 || gap === Infinity)
      throw new RangeError("Clearance needs named supports and a finite nonnegative gap.");
    const solids = "carrier" in products ? products.carrier.solids : products.solids;
    const features = "carrier" in products ? undefined : products.features;
    let select: ((scope: readonly string[], target: string) => readonly { readonly partId: string }[]) | undefined;
    const obstacles: IClearanceSolid[] = [];
    const seen: Set<string> = new Set();
    for (const [i, name] of parts.entries()) {
      const direct = solids && Object.hasOwn(solids, name);
      if (!direct && features)
        select ??= prepareLawPaths(features, (feature) =>
          attach.wearer.target === "part-model" ? feature.source.path.slice(1) : feature.source.path);
      const ids = direct ? [name] : select?.([], name).map((feature) => feature.partId) ?? [];
      let found = false;
      for (const id of ids) {
        if (seen.has(id)) {
          found = true;
          continue;
        }
        const shapes = solids && Object.hasOwn(solids, id) ? solids[id] : undefined;
        if (!shapes?.length) continue;
        found = true;
        seen.add(id);
        const placement = "carrier" in products
          ? resolve({ target: "joint", id, frame: identity() }) : identity();
        for (const solid of shapes)
          obstacles.push(clearanceSolid(id, placement, { frame: identity(), solid }));
      }
      if (!found)
        issues.tell("model.attachment", "reference", [...path, "parts", i], "Missing carrier solid.", name);
    }
    if (!obstacles.length) return at;
    const moving: IClearanceMember[] = [];
    for (const part of tree.parts) if (!part.drawnOnly) include(part);
    for (const group of tree.bodyGroups ?? []) include(group);
    const delta = clearanceShift(moving, obstacles, {
      toward: rotateVector(target.rotation, { x: toward[0], y: toward[1], z: toward[2] }),
      gap,
    }, parts);
    return { ...at, translation: add(at.translation, delta) };

    function include(body: IPartLawTree.IBody): void {
      if (!body.solids.length) return;
      const placement = compose(at, link(body.link));
      moving.push({
        id: body.id,
        origin: placement.translation,
        solids: body.solids.map((solid) => clearanceSolid(body.id, placement, { frame: identity(), solid })),
      });
    }
  }) ?? at;
}
