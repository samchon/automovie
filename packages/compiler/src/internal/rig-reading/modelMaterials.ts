import type {
  IAutoMovieModelFriction,
  IAutoMovieModelSubstance,
  IAutoMovieRigLink,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";
import { soleSphere } from "./soleSphere";

/**
 * Make a material for each surface that the solids and the sites of a model name.
 *
 * The coefficient of a matter on itself is that of the material. One against another
 * matter is a pair, and where both of them measured it the first one states it. A rig has
 * one coefficient, so the one at rest is taken and a different one in motion is
 * reported. A material without a measured answer has only its name.
 *
 * A ball measured the force that slows its rolling as a share `c` of its weight. The force
 * that bears it then lies `c · r` ahead of its touch.
 */
export function modelMaterials(
  source: Pick<IModelSource, "outcome" | "restitution" | "substances">,
  links: readonly IAutoMovieRigLink[],
  sites: readonly IAutoMovieRigSite[],
  report: IRigFinding[],
): readonly IAutoMovieRigMaterial[] {
  const ids: Set<string> = new Set(links.flatMap((link) => link.solids.map((solid) => solid.material)));
  for (const { material } of sites) if (material !== undefined) ids.add(material);
  const radius: number | null = soleSphere(links);
  const share: number | undefined = source.outcome?.rolling;
  const slower: string[] = [];
  const stated: Set<string> = new Set();
  const materials: readonly IAutoMovieRigMaterial[] = [...ids].map((id): IAutoMovieRigMaterial => {
    const substance: IAutoMovieModelSubstance | undefined = Object.hasOwn(source.substances, id)
      ? source.substances[id]
      : undefined;
    const rows: readonly IAutoMovieModelFriction[] = (substance?.friction ?? []).filter(
      (row) => !stated.has(JSON.stringify([row.against, id])),
    );
    for (const row of rows) {
      stated.add(JSON.stringify([id, row.against]));
      if (row.kinetic !== row.static) slower.push(`${id} on ${row.against}`);
    }
    const friction: number | undefined = rows.find((row) => row.against === id)?.static;
    const pairs: readonly IAutoMovieRigMaterial.IPair[] = rows
      .filter((row) => row.against !== id)
      .map((row) => ({ with: row.against, friction: row.static }));
    return {
      id,
      ...(friction === undefined ? {} : { friction }),
      ...(source.restitution === null ? {} : { restitution: source.restitution }),
      ...(radius === null || share === undefined ? {} : { rolling: share * radius }),
      ...(pairs.length === 0 ? {} : { pairs }),
    };
  });
  if (slower.length > 0)
    report.push(rigFinding({
      kind: "unsupported",
      severity: "warning",
      segments: [],
      value: slower.join(", "),
      expected: "One coefficient of friction for each pair",
      reason: "These pairs hold better at rest than in motion, and a rig states one coefficient.",
      fix: "Nothing, where no surface slides. State the coefficient in motion for a body that does.",
    }));
  return materials;
}
