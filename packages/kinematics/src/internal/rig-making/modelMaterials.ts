import type {
  IAutoMovieModelFriction,
  IAutoMovieModelSubstance,
  IAutoMovieRigLink,
  IAutoMovieRigLoose,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
} from "@automovie/interface";
import { AutoMoviePhysicsRollingResistance } from "@automovie/physics";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { rigProperty } from "./rigProperty";
import { soleSphere } from "./soleSphere";

/**
 * Make a material for each surface that the solids, the loose parts and the sites of a model name.
 *
 * The coefficient of a matter on itself is that of the material. One against another
 * matter is a pair, and where both of them measured it the first one states it. The one in
 * motion is stated where it differs from the one at rest. A material without a measured answer
 * has only its name.
 *
 * A ball measured the force that slows its rolling as a share `c` of its weight. The force
 * that bears it then lies `c · r` ahead of its touch.
 *
 * A filled part gives way under a load as its test measured it. Its solids name the
 * material `<part>#surface`.
 */
export function modelMaterials(
  source: Pick<IModelSource, "outcome" | "restitution" | "substances" | "yields"> &
    Partial<Pick<IModelSource, "statedRig" | "partSites">>,
  links: readonly IAutoMovieRigLink[],
  loose: readonly IAutoMovieRigLoose[],
  sites: readonly IAutoMovieRigSite[],
  report: IRigFinding[] = [],
): readonly IAutoMovieRigMaterial[] {
  const ids: Set<string> = new Set(
    links.flatMap((link) => link.solids.map((solid) => solid.material)),
  );
  for (const part of loose) if (part.type !== "joints") ids.add(part.material);
  for (const { material } of sites)
    if (material !== undefined) ids.add(material);
  // A drawing can carry a contact without contributing a solid. Leave
  // undeclared names for rig admission to report at the referring sites.
  const { partSites } = source;
  for (const { id, material } of source.statedRig?.sites ?? [])
    if (
      material !== undefined &&
      (Object.hasOwn(source.substances, material) ||
        (partSites && Object.hasOwn(partSites, id) && partSites[id]!.material === material))
    )
      ids.add(material);
  const pressed: ReadonlyMap<string, IAutoMovieRigMaterial.IPressed> = new Map(
    Object.entries(source.yields).flatMap(
      (
        [part, give],
      ): readonly (readonly [string, IAutoMovieRigMaterial.IPressed])[] =>
        give.type !== "squeeze"
          ? []
          : [
              [
                `${part}#surface`,
                {
                  area: give.area,
                  rows: give.readings.map(({ load, depth }) => ({
                    force: load,
                    depth,
                  })),
                  greatest: give.greatest,
                },
              ],
            ],
    ),
  );
  const radius: number | null = soleSphere(links);
  const share: number | undefined = source.outcome?.rolling;
  const rolling: number | null = radius === null || share === undefined
    ? null
    : rigProperty(
        report,
        ["outcome", "rolling"],
        AutoMoviePhysicsRollingResistance.leverArm({
          coefficient: share,
          radius,
        }),
      );
  const stated: Set<string> = new Set();
  return [...ids].map((id): IAutoMovieRigMaterial => {
    const substance: IAutoMovieModelSubstance | undefined = Object.hasOwn(source.substances, id)
      ? source.substances[id]
      : undefined;
    const rows: readonly IAutoMovieModelFriction[] = (substance?.friction ?? []).filter(
      (row) => !stated.has(JSON.stringify([row.against, id])),
    );
    for (const row of rows) stated.add(JSON.stringify([id, row.against]));
    const own: IAutoMovieModelFriction | undefined = rows.find((row) => row.against === id);
    const pairs: readonly IAutoMovieRigMaterial.IPair[] = rows
      .filter((row) => row.against !== id)
      .map((row) => ({ with: row.against, ...frictionOf(row) }));
    return {
      id,
      ...(own === undefined ? {} : frictionOf(own)),
      ...(source.restitution === null ? {} : { restitution: source.restitution }),
      ...(rolling === null ? {} : { rolling }),
      ...(pressed.has(id) ? { pressed: pressed.get(id)! } : {}),
      ...(substance?.acoustic === undefined ? {} : { acoustic: substance.acoustic }),
      ...(substance?.scraping === undefined ? {} : { scraping: substance.scraping.power }),
      ...(pairs.length === 0 ? {} : { pairs }),
    };
  });
}

/** Both coefficients of a measured pair. */
function frictionOf(
  { static: friction, kinetic }: IAutoMovieModelFriction,
): Pick<IAutoMovieRigMaterial.IPair, "friction" | "sliding"> {
  return { friction, ...(kinetic === friction ? {} : { sliding: kinetic }) };
}
