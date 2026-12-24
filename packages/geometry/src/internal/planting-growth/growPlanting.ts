import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryRandom } from "../../random/AutoMovieGeometryRandom";
import type {
  IAutoMovieMesh,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingChild,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingLeaf,
  IAutoMoviePlantingState,
  IAutoMoviePlantingStructure,
} from "@automovie/interface";

import { plantingCanopyBounds } from "../planting-bounds/plantingCanopyBounds";
import { plantingLeaf } from "../planting-mesh/plantingLeaf";
import { preparePlantingContainsPoint } from "../planting-pruning/preparePlantingContainsPoint";
import { preparePlantingPruningDistance } from "../planting-pruning/preparePlantingPruningDistance";
import { SALT_LENGTH } from "../planting-salts/SALT_LENGTH";
import { SALT_TRUNK } from "../planting-salts/SALT_TRUNK";
import type { IGrowPlantingEmitProps } from "./IGrowPlantingEmitProps";
import type { IGrowPlantingEnd } from "./IGrowPlantingEnd";
import type { IGrowPlantingTip } from "./IGrowPlantingTip";
import { bearLeaves } from "./bearLeaves";
import { childAxis } from "./childAxis";
import { jitter } from "./jitter";
import { taperAt } from "./taperAt";
import { unitOr } from "./unitOr";

const deriveSeed = AutoMovieGeometryRandom.deriveSeed;
const mixSeed = AutoMovieGeometryMath.mixSeed;

/**
 * Derive recipe-local depth-first branches and leaves at one normalized
 * growth stage, pruning emitted branches and throwing on declared cap overflow.
 *
 * Each child draws from the stream of its own id under its parent, so adding,
 * dropping or reordering a sibling leaves it as it was. A child's radius may
 * follow its parent's taper at the fork. Both come from ProcThreeTree (68fe2ed,
 * `src/grow.js`, whose branch streams hash the branch's identity and whose
 * `childOriginCap` reads the parent's radius at the attachment).
 */
export function growPlanting(
  domain: IAutoMoviePlantingDomain,
): IAutoMoviePlantingState {
  const structure: IAutoMoviePlantingStructure = domain.structure;
  const branches: IAutoMoviePlantingBranch[] = [];
  const leaves: IAutoMoviePlantingLeaf[] = [];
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
  // The leading 52 bits of each child id's hash, which a number holds exactly.
  const childKeys: number[] = structure.children.map(
    (child: IAutoMoviePlantingChild): number =>
      Number.parseInt(deriveSeed("planting-child", child.id).slice(0, 13), 16),
  );
  // The branches not yet grown, the next one last: each recipe-local branch is
  // emitted with its leaf occurrences and then its surviving children, in
  // authored depth-first order, refusing declared cap overflow before
  // publication.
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
  while (waiting.length !== 0) {
    const props: IGrowPlantingEmitProps = waiting.pop()!;
    const reach: number = extension(props.level);
    if (reach === 0) continue;
    if (!contains(props.base)) continue;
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
    branches.push({
      id: props.id,
      parent: props.parent,
      level: props.level,
      start: props.base,
      end,
      radiusStart: props.radiusStart,
      radiusEnd,
      pruned: cut !== null,
    });
    if (branches.length > domain.budget.maxBranches)
      throw new Error(
        `planting "${domain.id}" exceeded its declared cap of ${domain.budget.maxBranches} branches`,
      );
    for (const leaf of bearLeaves({
      domain,
      branch: props.id,
      level: props.level,
      key: props.key,
      base: props.base,
      axis: props.axis,
      length: grown,
      radiusStart: props.radiusStart,
      radiusEnd,
      room: domain.budget.maxLeaves - leaves.length,
    }))
      leaves.push(leaf);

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
    // The first child is grown next.
    waiting.push(...children.reverse());
  }

  const leaf: IAutoMovieMesh | undefined = domain.foliage?.leaf;
  return {
    domain: domain.id,
    stage: domain.growth.stage,
    branches,
    leaves,
    ...(leaf === undefined ? {} : { leaf }),
    bounds: plantingCanopyBounds(branches, leaves, plantingLeaf({ leaf })),
  };
}
