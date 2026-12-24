import type {
  IAutoMovieModelFriction,
  IAutoMovieModelSubstance,
  IAutoMovieRigLink,
  IAutoMovieRigLoose,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";
import { soleSphere } from "./soleSphere";

/**
 * Make a material for each surface that the solids, the loose parts and the sites of a model name.
 *
 * The coefficient of a matter on itself is that of the material. One against another
 * matter is a pair, and where both of them measured it the first one states it. A rig has
 * one coefficient, so the one at rest is taken and a different one in motion is
 * reported. A material without a measured answer has only its name.
 *
 * A ball measured the force that slows its rolling as a share `c` of its weight. The force
 * that bears it then lies `c · r` ahead of its touch.
 *
 * A filled part gives way under a load as its test measured it. Its solids name the
 * material `<part>#surface`.
 */
export function modelMaterials(
  source: Pick<IModelSource, "outcome" | "restitution" | "substances" | "yields">,
  links: readonly IAutoMovieRigLink[],
  loose: readonly IAutoMovieRigLoose[],
  sites: readonly IAutoMovieRigSite[],
  report: IRigFinding[],
): readonly IAutoMovieRigMaterial[] {
  const ids: Set<string> = new Set(links.flatMap((link) => link.solids.map((solid) => solid.material)));
  for (const part of loose) if (part.type !== "joints") ids.add(part.material);
  for (const { material } of sites) if (material !== undefined) ids.add(material);
  const pressed: ReadonlyMap<string, IAutoMovieRigMaterial.IPressed> = new Map(Object.entries(source.yields).flatMap(
    ([part, give]): readonly (readonly [string, IAutoMovieRigMaterial.IPressed])[] => give.type !== "squeeze" ? [] : [[
      `${part}#surface`,
      { area: give.area, rows: give.readings.map(({ load, depth }) => ({ force: load, depth })), greatest: give.greatest },
    ]],
  ));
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
      ...(pressed.has(id) ? { pressed: pressed.get(id)! } : {}),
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
