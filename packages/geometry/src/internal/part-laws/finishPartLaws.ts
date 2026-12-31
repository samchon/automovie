import type { IAutoMoviePartLaws, IAutoMoviePartUse, IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import type { IAutoMovieGeometryPartInput } from "../../model/IAutoMovieGeometryPartInput";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import type { IPartLawTree } from "./IPartLawTree";
import { groundPart } from "./groundPart";
import { mountPart } from "./mountPart";

/** Retain active declarations in occurrence order and return one placement for the entire subtree. */
export function finishPartLaws(
  use: IAutoMoviePartUse,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  choices: Readonly<Record<string, string>>,
  path: readonly string[],
  source: readonly (string | number)[],
  tree: IPartLawTree,
  frames: () => ReadonlyMap<string, IAutoMovieTransform>,
  carrier: IAutoMovieGeometryPartInput["resolveCarrier"],
  issues: ModelIssues,
): IAutoMovieTransform | undefined {
  const local: IAutoMoviePartLaws | undefined =
    use.part.type === "assembly" || use.part.type === "leaf" ? use.part : undefined;
  const own: AutoMovieGeometryPartLaws.IScope[] = [];
  for (const row of [use, local]) {
    if (!row) continue;
    const laws: IAutoMoviePartLaws = {};
    let active: boolean = false;
    for (const key of ["relations", "fits", "correction", "frictions", "stems", "acoustic"] as const) {
      if ((row !== use && use[key] !== undefined) || row[key] === undefined) continue;
      Object.assign(laws, { [key]: row[key] });
      active = true;
    }
    if (active) own.push({
      laws, source: row === use ? source : [...source, "part"], path, choices, values, units,
      ...((laws.stems || laws.fits) && use.scale !== undefined && { scale: use.scale }),
    });
  }
  if (own.length) tree.partLaws = tree.partLaws ? [...own, ...tree.partLaws] : own;
  const ground = use.ground ?? local?.ground;
  const attach = use.attach ?? local?.attach;
  if (!ground && !attach) return undefined;
  let links: ReadonlyMap<string, IAutoMovieTransform> | undefined;
  function link(id: string): IAutoMovieTransform {
    const frame = (links ??= frames()).get(id);
    if (!frame) throw new RangeError(`Unplaced link ${id}.`);
    return frame;
  }
  const shift = ground && groundPart(ground, path, tree, link, values, units,
    use.ground ? [...source, "ground"] : [...source, "part", "ground"], issues);
  if (!attach) return shift;
  const at = use.attach ? [...source, "attach"] : [...source, "part", "attach"];
  return issues.attempt("model.attachment", at, () =>
    mountPart(attach, carrier, shift, tree, link, values, units, at, issues)) ?? shift;
}
