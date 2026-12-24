import type {
  IAutoMovieGeometryError,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingGrownOrgan,
  IAutoMoviePlantingOrgan,
  IAutoMoviePlantingOrganPlace,
  IAutoMoviePlantingState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { deriveSeed } from "../counter-random/deriveSeed";
import { missGeometry } from "../geometry-result/missGeometry";
import { modelForms } from "../model-form/modelForms";
import type { IGrowthEnvelope } from "../model-vegetation/IGrowthEnvelope";
import type { IGrowthRule } from "../model-vegetation/IGrowthRule";
import { fitGrowth } from "../model-vegetation/fitGrowth";
import { growthEnvelope } from "../model-vegetation/growthEnvelope";
import { plantingCanopyBounds } from "../planting-bounds/plantingCanopyBounds";
import { bearOrgan } from "./bearOrgan";
import { organsOf } from "./organsOf";

const mixSeed = AutoMovieGeometryMath.mixSeed;

/**
 * Grow a validated recipe by the one growth of the models, and set its organs on the
 * limbs.
 *
 * At the recipe's branch cap the plant keeps what grew from the origin outward, so the
 * finest twigs are missing first. At its organ cap every limb keeps the same share of
 * what it bears. `findings` tells either.
 *
 * Each organ draws from a stream of its own on every limb, so another organ, or a
 * bearing with an `id` beside another, leaves it as it was.
 */
export function growPlant(domain: IAutoMoviePlantingDomain): IAutoMoviePlantingState {
  const findings: IAutoMovieGeometryError[] = [];
  const rule: IGrowthRule = { ...domain.growth, most: domain.budget.maxBranches };
  const tell = (field: string, reason: string): void => {
    findings.push(
      missGeometry(
        "construction",
        `planting "${domain.id}": ${reason}`,
        field === "most"
          ? {
              path: "$input.budget.maxBranches",
              value: domain.budget.maxBranches,
              expected: "A cap that holds every branch of the recipe at its age.",
              fix: "Raise the cap, or state fewer rounds, limbs or sections.",
            }
          : { path: `$input.growth.${field}`, value: null },
      ),
    );
  };
  const envelope: IGrowthEnvelope | undefined = rule.within &&
    growthEnvelope(rule.within, modelForms({ shape: rule.within.shape, physical: false }), tell);
  const { wood, metres, thickness }: fitGrowth.IFitted = fitGrowth(rule, tell, envelope);

  // Every straight section is a branch, borne by the one it stands on.
  const limbs: ILimb[] = wood.map(({ id, depth, parent, at, key, rows, length, cut }): ILimb => {
    const points: readonly IAutoMovieVector3[] = rows.map(({ translation }): IAutoMovieVector3 => metres(translation));
    const bearer: string | null = parent < 0
      ? null
      : branchId(wood[parent]!.id, Math.min(Math.floor(at), wood[parent]!.rows.length - 2));
    const branches: IAutoMoviePlantingBranch[] = points.slice(1).map((end, i): IAutoMoviePlantingBranch => ({
      id: branchId(id, i),
      parent: i === 0 ? bearer : branchId(id, i - 1),
      level: depth,
      start: points[i]!,
      end,
      radiusStart: rows[i]!.radius * thickness,
      radiusEnd: rows[i + 1]!.radius * thickness,
      pruned: cut && i === points.length - 2,
    }));
    return {
      id,
      depth,
      key: hashKey(key),
      branches,
      length,
    };
  });
  const branches: IAutoMoviePlantingBranch[] = limbs.flatMap((limb) => limb.branches);

  // How many each organ asks of each limb, organ by organ.
  const asked: number[] = domain.organs.flatMap(
    (organ: IAutoMoviePlantingOrgan): number[] =>
      limbs.map(({ depth, length }): number => organsOf(organ, depth, length)),
  );
  const total: number = asked.reduce(
    (sum: number, count: number): number => sum + count,
    0,
  );
  const room: number = Math.max(0, Math.floor(domain.budget.maxOrgans));
  if (total > room)
    findings.push(
      missGeometry(
        "construction",
        `planting "${domain.id}" bears ${total} organs, more than its cap of ${domain.budget.maxOrgans}; every limb keeps the same share of its own`,
        {
          path: "$input.budget.maxOrgans",
          value: domain.budget.maxOrgans,
          expected: `A cap of at least ${total} organs.`,
          fix: "Raise the cap, or state a lower density.",
        },
      ),
    );
  // The organs up to a limb, cut to the cap: the shares of all add up to the
  // cap without a rest.
  function keep(count: number): number {
    return total <= room ? count : Math.floor((count / total) * room);
  }
  let next: number = 0;
  let before: number = 0;
  const organs: IAutoMoviePlantingGrownOrgan[] = domain.organs.map(
    (organ: IAutoMoviePlantingOrgan): IAutoMoviePlantingGrownOrgan => {
      const organKey: number = hashKey(deriveSeed("planting-organ", organ.id));
      const places: IAutoMoviePlantingOrganPlace[] = limbs.flatMap(
        (limb): IAutoMoviePlantingOrganPlace[] => {
          const after: number = before + asked[next++]!;
          const count: number = keep(after) - keep(before);
          before = after;
          return bearOrgan({
            organ,
            seed: rule.seed,
            limb: limb.id,
            key: mixSeed(organKey, limb.key),
            branches: limb.branches,
            count,
          });
        },
      );
      return {
        id: organ.id,
        ...(organ.mesh === undefined ? {} : { mesh: organ.mesh }),
        places,
      };
    },
  );

  return {
    domain: domain.id,
    stage: rule.age?.stage ?? 1,
    branches,
    organs,
    bounds: plantingCanopyBounds(branches, organs),
    ...(findings.length === 0 ? {} : { findings }),
  };
}

/** A grown limb as the straight branches of the plant. */
interface ILimb {
  readonly id: string;
  readonly depth: number;
  readonly key: number;
  readonly branches: readonly IAutoMoviePlantingBranch[];

  /** Metres along all of them. */
  readonly length: number;
}

/** A limb's first section has the limb's own id. */
function branchId(limb: string, section: number): string {
  return section === 0 ? limb : `${limb}~${section}`;
}

/** The leading 52 bits of a hash, which a number holds exactly. */
function hashKey(hash: string): number {
  return Number.parseInt(hash.slice(0, 13), 16);
}
