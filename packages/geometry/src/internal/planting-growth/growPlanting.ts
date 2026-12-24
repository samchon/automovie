import type {
  IAutoMovieGeometryError,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingChild,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingGrownOrgan,
  IAutoMoviePlantingOrgan,
  IAutoMoviePlantingOrganPlace,
  IAutoMoviePlantingState,
  IAutoMoviePlantingStructure,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryRandom } from "../../random/AutoMovieGeometryRandom";
import { missGeometry } from "../geometry-result/missGeometry";
import { plantingCanopyBounds } from "../planting-bounds/plantingCanopyBounds";
import { preparePlantingContainsPoint } from "../planting-pruning/preparePlantingContainsPoint";
import { preparePlantingPruningDistance } from "../planting-pruning/preparePlantingPruningDistance";
import { SALT_LENGTH } from "../planting-salts/SALT_LENGTH";
import { SALT_TRUNK } from "../planting-salts/SALT_TRUNK";
import type { IGrowPlantingEmitProps } from "./IGrowPlantingEmitProps";
import type { IGrowPlantingEnd } from "./IGrowPlantingEnd";
import type { IGrowPlantingTip } from "./IGrowPlantingTip";
import type { IGrownPlantingBranch } from "./IGrownPlantingBranch";
import { bearOrgan } from "./bearOrgan";
import { childAxis } from "./childAxis";
import { jitter } from "./jitter";
import { organsOf } from "./organsOf";
import { taperAt } from "./taperAt";
import { unitOr } from "./unitOr";

const deriveSeed = AutoMovieGeometryRandom.deriveSeed;
const mixSeed = AutoMovieGeometryMath.mixSeed;

/**
 * Derive recipe-local depth-first branches and what they bear at one normalized
 * growth stage, pruning emitted branches.
 *
 * The plant grows level by level. At the recipe's branch cap it keeps what grew
 * so far, so the finest twigs are missing first. At its organ cap every
 * branch keeps the same share of what it bears. `findings` tells either.
 *
 * Each child draws from the stream of its own id under its parent, so adding,
 * dropping or reordering a sibling leaves it as it was, and so does each organ
 * on a branch. A child's radius may
 * follow its parent's taper at the fork. Both come from ProcThreeTree (68fe2ed,
 * `src/grow.js`, whose branch streams hash the branch's identity and whose
 * `childOriginCap` reads the parent's radius at the attachment).
 */
export function growPlanting(
  domain: IAutoMoviePlantingDomain,
): IAutoMoviePlantingState {
  const structure: IAutoMoviePlantingStructure = domain.structure;
  const findings: IAutoMovieGeometryError[] = [];
  const contains = preparePlantingContainsPoint(domain.pruning);
  const prune = preparePlantingPruningDistance(domain.pruning);
  const span: number = 1 - domain.growth.onset * (structure.levels - 1);
  /**
   * Clamp this admitted level growth law to the normalized extension interval
   * using the recipe-wide positive span.
   */
  function extension(level: number): number {
    const raw: number =
      (domain.growth.stage - domain.growth.onset * level) / span;
    if (raw <= 0) return 0;
    return raw >= 1 ? 1 : raw;
  }

  const trunkKey: number = mixSeed(domain.seed, SALT_TRUNK);
  const forkRadiusRatio: number | undefined = structure.forkRadiusRatio;
  /** The leading 52 bits of an id's hash, which a number holds exactly. */
  function idKey(kind: string, { id }: { id: string }): number {
    return Number.parseInt(deriveSeed(kind, id).slice(0, 13), 16);
  }
  const childKeys: number[] = structure.children.map(
    (child: IAutoMoviePlantingChild): number => idKey("planting-child", child),
  );
  // Every branch that may grow, level by level, with the ordinal of its parent
  // among the grown ones.
  const parents: number[] = [-1];
  const waiting: IGrowPlantingEmitProps[] = [
    {
      id: "trunk",
      parent: null,
      level: 0,
      key: trunkKey,
      base: { x: 0, y: 0, z: 0 },
      axis: unitOr(structure.axis, { x: 0, y: 1, z: 0 }),
      fullLength:
        structure.length *
        jitter(domain.seed, trunkKey, SALT_LENGTH, structure.lengthJitter),
      radiusStart: structure.radius,
    },
  ];
  const grownBranches: IGrownPlantingBranch[] = [];
  for (let next: number = 0; next < waiting.length; ++next) {
    const props: IGrowPlantingEmitProps = waiting[next]!;
    const reach: number = extension(props.level);
    if (reach === 0) continue;
    if (!contains(props.base)) continue;
    if (grownBranches.length + 1 > domain.budget.maxBranches) {
      findings.push(
        missGeometry(
          "construction",
          `planting "${domain.id}" grows more branches than its cap of ${domain.budget.maxBranches}; the branch "${props.id}" and those after it, level by level, are left out`,
          {
            path: "$input.budget.maxBranches",
            value: domain.budget.maxBranches,
            expected: "A cap that holds every branch of the recipe at its stage.",
            fix: "Raise the cap, or state fewer levels or children.",
          },
        ),
      );
      break;
    }
    const length: number = props.fullLength * reach;
    const tip: IGrowPlantingTip = {
      x: props.base.x + props.axis.x * length,
      y: props.base.y + props.axis.y * length,
      z: props.base.z + props.axis.z * length,
    };
    const cut: number | null = prune(props.base, props.axis, length);
    const end: IGrowPlantingEnd =
      cut === null
        ? tip
        : {
            x: props.base.x + props.axis.x * cut,
            y: props.base.y + props.axis.y * cut,
            z: props.base.z + props.axis.z * cut,
          };
    const grown: number = cut === null ? length : cut;
    const radiusEnd: number = props.radiusStart * structure.radiusRatio;
    const at: number = grownBranches.length;
    grownBranches[parents[next]!]?.children.push(at);
    grownBranches.push({
      branch: {
        id: props.id,
        parent: props.parent,
        level: props.level,
        start: props.base,
        end,
        radiusStart: props.radiusStart,
        radiusEnd,
        pruned: cut !== null,
      },
      props,
      length: grown,
      children: [],
    });

    if (props.level + 1 >= structure.levels) continue;
    const children: IGrowPlantingEmitProps[] = structure.children.flatMap(
      (
        child: IAutoMoviePlantingChild,
        index: number,
      ): IGrowPlantingEmitProps[] => {
        const emergence: number = child.offset * length;
        if (emergence > grown) return [];
        const key: number = mixSeed(childKeys[index]!, props.key);
        return [
          {
            id: `${props.id}/${child.id}`,
            parent: props.id,
            level: props.level + 1,
            key,
            base: {
              x: props.base.x + props.axis.x * emergence,
              y: props.base.y + props.axis.y * emergence,
              z: props.base.z + props.axis.z * emergence,
            },
            axis: childAxis(domain, props.axis, child.direction, key),
            fullLength:
              props.fullLength *
              structure.lengthRatio *
              jitter(domain.seed, key, SALT_LENGTH, structure.lengthJitter),
            radiusStart:
              forkRadiusRatio === undefined || grown === 0
                ? radiusEnd
                : forkRadiusRatio *
                  taperAt(props.radiusStart, radiusEnd, emergence / grown),
          },
        ];
      },
    );
    for (const child of children) {
      waiting.push(child);
      parents.push(at);
    }
  }

  // Each branch before its children, the children in authored order.
  const ordered: IGrownPlantingBranch[] = [];
  const open: number[] = grownBranches.length === 0 ? [] : [0];
  while (open.length !== 0) {
    const grown: IGrownPlantingBranch = grownBranches[open.pop()!]!;
    ordered.push(grown);
    for (let i: number = grown.children.length - 1; i >= 0; --i)
      open.push(grown.children[i]!);
  }
  const branches: IAutoMoviePlantingBranch[] = ordered.map(
    ({ branch }: IGrownPlantingBranch): IAutoMoviePlantingBranch => branch,
  );

  // How many each organ asks of each branch, organ by organ.
  const asked: number[] = domain.organs.flatMap(
    (organ: IAutoMoviePlantingOrgan): number[] =>
      ordered.map(({ props, length }: IGrownPlantingBranch): number =>
        organsOf(organ, props.level, length)
      ),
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
        `planting "${domain.id}" bears ${total} organs, more than its cap of ${domain.budget.maxOrgans}; every branch keeps the same share of its own`,
        {
          path: "$input.budget.maxOrgans",
          value: domain.budget.maxOrgans,
          expected: `A cap of at least ${total} organs.`,
          fix: "Raise the cap, or state a lower density.",
        },
      ),
    );
  // The organs up to a branch, cut to the cap: the shares of all add up to the
  // cap without a rest.
  function keep(count: number): number {
    return total <= room ? count : Math.floor((count / total) * room);
  }
  let next: number = 0;
  let before: number = 0;
  const organs: IAutoMoviePlantingGrownOrgan[] = domain.organs.map(
    (organ: IAutoMoviePlantingOrgan): IAutoMoviePlantingGrownOrgan => {
      const organKey: number = idKey("planting-organ", organ);
      const places: IAutoMoviePlantingOrganPlace[] = ordered.flatMap(
        ({ branch, props, length }: IGrownPlantingBranch): IAutoMoviePlantingOrganPlace[] => {
          const after: number = before + asked[next++]!;
          const count: number = keep(after) - keep(before);
          before = after;
          return bearOrgan({
            organ,
            seed: domain.seed,
            branch: props.id,
            key: mixSeed(organKey, props.key),
            base: props.base,
            axis: props.axis,
            length,
            radiusStart: branch.radiusStart,
            radiusEnd: branch.radiusEnd,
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
    stage: domain.growth.stage,
    branches,
    organs,
    bounds: plantingCanopyBounds(branches, organs),
    ...(findings.length === 0 ? {} : { findings }),
  };
}
