import {
  type IAutoMovieLowerPlantingInstallation,
  type IAutoMoviePlantingArrangement,
  type IAutoMoviePlantingBranch,
  type IAutoMoviePlantingBudget,
  type IAutoMoviePlantingBudgetInput,
  type IAutoMoviePlantingCluster,
  type IAutoMoviePlantingDomain,
  type IAutoMoviePlantingFrame,
  type IAutoMoviePlantingLeaf,
  type IAutoMoviePlantingState,
  type IAutoMoviePruningEnvelope,
  type IAutoMovieQuaternion,
  type IAutoMovieSoftBounds,
  type IAutoMovieValidatePlantingCluster,
  type IAutoMovieValidatePlantingDomain,
  type IAutoMovieValidatePlantingInstallations,
  type IAutoMovieValidation,
  type IAutoMovieVector3,
  type IAutoMoviePlantingPlacement,
  type IAutoMoviePlantingFoliage,
  type IAutoMoviePlantingStructure,
  type IAutoMoviePlantingChild,
  type AutoMovieSoftAnalysisStatus,
  type IAutoMovieSoftAnalysis,
  type IAutoMovieViolationCollector,
  type IAutoMovieFluidDomain,
  type IAutoMovieBuiltSpace,
  type IAutoMovieBuiltElement,
  type IAutoMovieBuiltBoundary,
  type IAutoMovieBuiltSurface,
  type IAutoMoviePlantingInstallation,
  type IAutoMoviePlantingSupport,
  type IAutoMoviePlantingIrrigation,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEnginePlantingMaxMembers } from "./AutoMovieEnginePlantingMaxMembers";
import { AutoMovieEnginePlantingMaxAttempts } from "./AutoMovieEnginePlantingMaxAttempts";
import { AutoMovieEnginePlantingMaxLevels } from "./AutoMovieEnginePlantingMaxLevels";
import { AutoMovieEnginePlantingMaxChildren } from "./AutoMovieEnginePlantingMaxChildren";
import { AutoMovieEnginePlantingMaxBranches } from "./AutoMovieEnginePlantingMaxBranches";
import { AutoMovieEnginePlantingMaxLeaves } from "./AutoMovieEnginePlantingMaxLeaves";
import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

const SALT_PLACE_X: number = 0x706c6378;

const SALT_PLACE_Z: number = 0x706c637a;

const SALT_PLACE_YAW: number = 0x79617700;

const SALT_PLACE_SCALE: number = 0x73636c00;

const SALT_TRUNK: number = 0x74726e6b;

const SALT_LENGTH: number = 0x6c656e67;

const SALT_DIRECTION: number = 0x64697200;

const SALT_LEAF_SCALE: number = 0x6c656166;

const SALT_LEAF_ROLL: number = 0x726f6c6c;

/** Public operations for Auto Movie Engine Planting. */
export namespace AutoMovieEnginePlanting {
  /**
   * Generate seeded full-TRS members in authored slot order, counting slots
   * rejected after their attempt limit. A minSpacing grid tests nearby accepted
   * positions; returned bounds enclose placement origins, not scaled plant
   * geometry. Production planting validation consumes the arrangement.
   */
  export function arrangePlantingCluster(
    cluster: IAutoMoviePlantingCluster,
  ): IAutoMoviePlantingArrangement {
    const placements: IAutoMoviePlantingPlacement[] = [];
    const spacing: number = cluster.minSpacing * cluster.minSpacing;
    // With no spacing rule nothing can ever be refused, so no index is built and
    // no neighbourhood is walked: `dx² + dz² < 0` has no solutions.
    const occupied: Map<
      string,
      IArrangePlantingClusterOccupiedEntryItem[]
    > | null =
      cluster.minSpacing > 0
        ? new Map<string, { x: number; z: number }[]>()
        : null;
    let rejected: number = 0;
    for (let slot: number = 0; slot < cluster.count; ++slot) {
      let placed: boolean = false;
      for (
        let attempt: number = 0;
        attempt < cluster.attempts && !placed;
        ++attempt
      ) {
        const x: number =
          cluster.anchor.x +
          (2 *
            AutoMovieEngineMath.seededValue(
              cluster.seed,
              slot,
              attempt,
              SALT_PLACE_X,
            ) -
            1) *
            cluster.extent.x;
        const z: number =
          cluster.anchor.z +
          (2 *
            AutoMovieEngineMath.seededValue(
              cluster.seed,
              slot,
              attempt,
              SALT_PLACE_Z,
            ) -
            1) *
            cluster.extent.z;
        if (
          occupied !== null &&
          crowded(occupied, cluster.minSpacing, spacing, x, z)
        )
          continue;
        placed = true;
        if (occupied !== null) {
          const [cx, cz]: [number, number] = cell(cluster.minSpacing, x, z);
          const key: string = `${cx},${cz}`;
          const bucket: IArrangePlantingClusterBucketItem[] | undefined =
            occupied.get(key);
          if (bucket === undefined) occupied.set(key, [{ x, z }]);
          else bucket.push({ x, z });
        }
        placements.push({
          id: `${cluster.id}#${slot}`,
          slot,
          translation: { x, y: cluster.anchor.y, z },
          rotation: plantingYaw(
            AutoMovieEngineMath.seededValue(cluster.seed, slot, SALT_PLACE_YAW),
            cluster.yawJitter,
          ),
          scale: {
            x: between(
              cluster.scale.min.x,
              cluster.scale.max.x,
              AutoMovieEngineMath.seededValue(
                cluster.seed,
                slot,
                SALT_PLACE_SCALE,
                0,
              ),
            ),
            y: between(
              cluster.scale.min.y,
              cluster.scale.max.y,
              AutoMovieEngineMath.seededValue(
                cluster.seed,
                slot,
                SALT_PLACE_SCALE,
                1,
              ),
            ),
            z: between(
              cluster.scale.min.z,
              cluster.scale.max.z,
              AutoMovieEngineMath.seededValue(
                cluster.seed,
                slot,
                SALT_PLACE_SCALE,
                2,
              ),
            ),
          },
        });
      }
      if (placed === false) ++rejected;
    }
    return {
      cluster: cluster.id,
      domain: cluster.domain,
      placements,
      rejected,
      bounds: AutoMovieEngineBuiltEnvironment.pointBounds(
        placements.map(
          (placement: IAutoMoviePlantingPlacement): IAutoMovieVector3 =>
            placement.translation,
        ),
      ),
    };
  }

  /**
   * Derive recipe-local depth-first branches and leaves at one normalized
   * growth stage. Level extension is
   * clamp((stage-onset_level)/(1-onset_(levels-1)),0,1); child-path seeds fix
   * jitter independently of traversal count. Analytic pruning cuts emitted
   * branches, and declared branch/leaf caps throw during emission. Production
   * planting validation consumes this geometry.
   */
  export function growPlanting(
    domain: IAutoMoviePlantingDomain,
  ): IAutoMoviePlantingState {
    const structure: IAutoMoviePlantingStructure = domain.structure;
    const branches: IAutoMoviePlantingBranch[] = [];
    const leaves: IAutoMoviePlantingLeaf[] = [];
    const span: number = 1 - domain.growth.onset * (structure.levels - 1);
    /*
     * Clamp this admitted level growth law to the normalized extension interval
     * using the recipe-wide positive span.
     */
    function extension(level: number): number {
      const raw: number =
        (domain.growth.stage - domain.growth.onset * level) / span;
      if (raw <= 0) return 0;
      return raw >= 1 ? 1 : raw;
    }

    /*
     * Emit one recipe-local branch, its leaf occurrences and surviving children
     * in authored depth-first order, refusing declared cap overflow before
     * publication.
     */

    function emit(props: IGrowPlantingEmitProps): void {
      const reach: number = extension(props.level);
      if (reach === 0) return;
      if (plantingContainsPoint(domain.pruning, props.base) === false) return;
      const length: number = props.fullLength * reach;
      const tip: IGrowPlantingTip = {
        x: props.base.x + props.axis.x * length,
        y: props.base.y + props.axis.y * length,
        z: props.base.z + props.axis.z * length,
      };
      const cut: number | null = plantingPruningDistance(
        domain.pruning,
        props.base,
        props.axis,
        length,
      );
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
      bearLeaves({
        domain,
        branch: props.id,
        level: props.level,
        key: props.key,
        base: props.base,
        axis: props.axis,
        length: grown,
        leaves,
      });

      if (props.level + 1 >= structure.levels) return;
      structure.children.forEach(
        (child: IAutoMoviePlantingChild, index: number): void => {
          const emergence: number = child.offset * length;
          if (emergence > grown) return;
          const key: number = AutoMovieEngineMath.mixSeed(
            index + 1,
            props.key,
          );
          emit({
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
            radiusStart: radiusEnd,
          });
        },
      );
    }

    const trunkKey: number = AutoMovieEngineMath.mixSeed(
      domain.seed,
      SALT_TRUNK,
    );
    emit({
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
    });

    return {
      domain: domain.id,
      stage: domain.growth.stage,
      branches,
      leaves,
      bounds: plantingCanopyBounds(branches, leaves),
    };
  }

  /**
   * Join one typed installation, cluster and recipe into a derived plant,
   * arrangement and explicit analysis. Invalid records or mismatched ids return
   * not-run with null geometry; derivation cap/numeric failures may propagate.
   * This public lowering API currently has test-only runtime reach.
   */
  export function lowerPlantingInstallation(
    props: IAutoMovieLowerPlantingInstallation.IProps,
  ): IAutoMoviePlantingFrame {
    const { installation, cluster, domain }: typeof props = props;
    /*
     * Create one recipe-attributed planting derivation status without retaining a
     * partial tree.
     */
    function analysis(
      status: AutoMovieSoftAnalysisStatus,
      reason: string | null,
    ): IAutoMovieSoftAnalysis {
      return {
        domain: domain.id,
        kind: "planting",
        status,
        reason,
        unsupported: [],
      };
    }
    if (validatePlantingDomain({ domain }).success === false)
      return {
        installation: installation.id,
        analysis: analysis(
          "not-run",
          `planting recipe "${domain.id}" did not validate, so nothing was grown`,
        ),
        plant: null,
        arrangement: null,
      };
    if (validatePlantingCluster({ cluster }).success === false)
      return {
        installation: installation.id,
        analysis: analysis(
          "not-run",
          `planting cluster "${cluster.id}" did not validate, so nothing was arranged`,
        ),
        plant: null,
        arrangement: null,
      };
    // The three records arrive separately, so every pairing is checked rather
    // than trusted: arranging one recipe by another's seed, or reporting one
    // bed's members under another installation's identity, would produce a frame
    // that looks derived and answers for nothing that was authored.
    if (cluster.domain !== domain.id)
      return {
        installation: installation.id,
        analysis: analysis(
          "not-run",
          `planting cluster "${cluster.id}" grows recipe "${cluster.domain}", not the supplied "${domain.id}"`,
        ),
        plant: null,
        arrangement: null,
      };
    if (installation.cluster !== cluster.id)
      return {
        installation: installation.id,
        analysis: analysis(
          "not-run",
          `planting installation "${installation.id}" places cluster "${installation.cluster}", not the supplied "${cluster.id}"`,
        ),
        plant: null,
        arrangement: null,
      };
    return {
      installation: installation.id,
      analysis: analysis("derived", null),
      plant: growPlanting(domain),
      arrangement: arrangePlantingCluster(cluster),
    };
  }

  /**
   * Measure a planting recipe's complete-tree branch/leaf upper counts and
   * optional requested member products without deriving geometry. Callers admit
   * bounded depth first; numeric products can overflow for unsupported huge
   * ungated values.
   */
  export function plantingBudget(
    props: IAutoMoviePlantingBudgetInput,
  ): IAutoMoviePlantingBudget {
    const { domain }: typeof props = props;
    const structure: IAutoMoviePlantingStructure = domain.structure;
    const foliage: IAutoMoviePlantingFoliage | null = domain.foliage;
    const children: number = structure.children.length;
    const spread: number = 1 + structure.lengthJitter;
    let worstCaseBranches: number = 0;
    let worstCaseLeaves: number = 0;
    let level: number = 1;
    let reach: number = structure.length * spread;
    for (let at: number = 0; at < structure.levels; ++at) {
      worstCaseBranches += level;
      if (foliage !== null && at >= foliage.minLevel)
        worstCaseLeaves += level * Math.floor(foliage.density * reach);
      level *= children;
      reach *= structure.lengthRatio * spread;
    }
    const members: number = props.cluster === undefined ? 1 : props.cluster.count;
    return {
      domain: domain.id,
      worstCaseBranches,
      worstCaseLeaves,
      maxBranches: domain.budget.maxBranches,
      maxLeaves: domain.budget.maxLeaves,
      members,
      worstCaseBranchInstances: worstCaseBranches * members,
      worstCaseLeafInstances: worstCaseLeaves * members,
    };
  }

  /**
   * Enclose emitted recipe-local stems and leaf cards for installation
   * containment.
   *
   * Stem endpoints carry radial support perpendicular to their axis. The larger
   * authored end radius covers both the declared taper and the viewer's
   * averaged cylinder.
   *
   * Leaves use the viewer's unit XY card transformed by their emitted scale,
   * rotation and translation; local Z scale does not thicken that card.
   */
  export function plantingCanopyBounds(
    branches: readonly IAutoMoviePlantingBranch[],
    leaves: readonly IAutoMoviePlantingLeaf[],
  ): IAutoMovieSoftBounds | null {
    if (branches.length === 0 && leaves.length === 0) return null;
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };

    /*
     * Fold one point and its axis-aligned radial support into this fresh
     * envelope.
     */
    function include(point: IAutoMovieVector3, support: IAutoMovieVector3): void {
      min.x = Math.min(min.x, point.x - support.x);
      min.y = Math.min(min.y, point.y - support.y);
      min.z = Math.min(min.z, point.z - support.z);
      max.x = Math.max(max.x, point.x + support.x);
      max.y = Math.max(max.y, point.y + support.y);
      max.z = Math.max(max.z, point.z + support.z);
    }
    for (const branch of branches) {
      const dx: number = branch.end.x - branch.start.x;
      const dy: number = branch.end.y - branch.start.y;
      const dz: number = branch.end.z - branch.start.z;
      const length: number = Math.hypot(dx, dy, dz);
      const ux: number = length === 0 ? 0 : dx / length;
      const uy: number = length === 0 ? 1 : dy / length;
      const uz: number = length === 0 ? 0 : dz / length;
      const radius: number = Math.max(branch.radiusStart, branch.radiusEnd);
      const support: IAutoMovieVector3 = {
        x: radius * Math.sqrt(Math.max(0, 1 - ux * ux)),
        y: radius * Math.sqrt(Math.max(0, 1 - uy * uy)),
        z: radius * Math.sqrt(Math.max(0, 1 - uz * uz)),
      };
      include(branch.start, support);
      include(branch.end, support);
    }
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const leaf of leaves)
      for (let x: number = -1; x <= 1; x += 2)
        for (let y: number = -1; y <= 1; y += 2) {
          const offset: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(leaf.rotation, {
              x: (x * leaf.scale.x) / 2,
              y: (y * leaf.scale.y) / 2,
              z: 0,
            });
          const corner: IAutoMovieVector3 = {
            x: leaf.translation.x + offset.x,
            y: leaf.translation.y + offset.y,
            z: leaf.translation.z + offset.z,
          };
          include(corner, zero);
        }
    return { min, max };
  }

  /**
   * Test a recipe-local point against the authored none, closed box or closed
   * sphere pruning envelope.
   */
  export function plantingContainsPoint(
    envelope: IAutoMoviePruningEnvelope,
    point: IAutoMovieVector3,
  ): boolean {
    if (envelope.kind === "none") return true;
    if (envelope.kind === "box")
      return (
        point.x >= envelope.min.x &&
        point.x <= envelope.max.x &&
        point.y >= envelope.min.y &&
        point.y <= envelope.max.y &&
        point.z >= envelope.min.z &&
        point.z <= envelope.max.z
      );
    const dx: number = point.x - envelope.center.x;
    const dy: number = point.y - envelope.center.y;
    const dz: number = point.z - envelope.center.z;
    return dx * dx + dy * dy + dz * dz <= envelope.radius * envelope.radius;
  }

  /**
   * Find the forward distance where an inside-base unit-axis segment leaves an
   * authored box or sphere, or null when the exit is not before the segment
   * end.
   */
  export function plantingPruningDistance(
    envelope: IAutoMoviePruningEnvelope,
    base: IAutoMovieVector3,
    axis: IAutoMovieVector3,
    length: number,
  ): number | null {
    if (envelope.kind === "none") return null;
    if (envelope.kind === "box") {
      let exit: number = Infinity;
      const low: number[] = [envelope.min.x, envelope.min.y, envelope.min.z];
      const high: number[] = [envelope.max.x, envelope.max.y, envelope.max.z];
      const from: number[] = [base.x, base.y, base.z];
      const direction: number[] = [axis.x, axis.y, axis.z];
      for (let at: number = 0; at < 3; ++at) {
        if (direction[at] === 0) continue;
        const bound: number = direction[at] > 0 ? high[at] : low[at];
        const distance: number = (bound - from[at]) / direction[at];
        if (distance < exit) exit = distance;
      }
      return exit < length ? exit : null;
    }
    const ox: number = base.x - envelope.center.x;
    const oy: number = base.y - envelope.center.y;
    const oz: number = base.z - envelope.center.z;
    const b: number = ox * axis.x + oy * axis.y + oz * axis.z;
    const c: number =
      ox * ox + oy * oy + oz * oz - envelope.radius * envelope.radius;
    const exit: number = -b + Math.sqrt(b * b - c);
    return exit < length ? exit : null;
  }

  /**
   * Produce a deterministic 32-bit FNV-1a diagnostic of selected branch and
   * leaf geometry encoded as little-endian float64 bytes. Equal digests can
   * collide and omit ids, domain metadata and authored relationships.
   */
  export function plantingStateDigest(state: IAutoMoviePlantingState): string {
    const values: number[] = [
      state.stage,
      state.branches.length,
      state.leaves.length,
    ];
    for (const branch of state.branches)
      values.push(
        branch.level,
        branch.start.x,
        branch.start.y,
        branch.start.z,
        branch.end.x,
        branch.end.y,
        branch.end.z,
        branch.radiusStart,
        branch.radiusEnd,
        branch.pruned ? 1 : 0,
      );
    for (const leaf of state.leaves)
      values.push(
        leaf.translation.x,
        leaf.translation.y,
        leaf.translation.z,
        leaf.rotation.x,
        leaf.rotation.y,
        leaf.rotation.z,
        leaf.rotation.w,
        leaf.scale.x,
        leaf.scale.y,
        leaf.scale.z,
      );
    const view: DataView<ArrayBuffer> = new DataView(new ArrayBuffer(8));
    let hash: number = 0x811c9dc5;
    for (const value of values) {
      view.setFloat64(0, value, true);
      for (let byte: number = 0; byte < 8; ++byte) {
        hash = (hash ^ view.getUint8(byte)) >>> 0;
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
    }
    return hash.toString(16).padStart(8, "0");
  }

  /**
   * Map a seeded sample to a rational-circle +Y turn, then normalized
   * quaternion interpolation toward identity by the admitted jitter fraction.
   */
  export function plantingYaw(
    sample: number,
    amount: number,
  ): IAutoMovieQuaternion {
    const doubled: number = 2 * sample;
    const half: number = Math.floor(doubled);
    const t: number = doubled - half;
    const denominator: number = 1 + t * t;
    const cosine: number = (1 - t * t) / denominator;
    const sine: number = (2 * t) / denominator;
    // `half === 1` lifts the first quadrant into the second by the quarter-turn
    // rotation `(c, s) -> (-s, c)`, so `φ` sweeps the whole half-turn that a full
    // turn of the branch corresponds to.
    const w: number = half === 0 ? cosine : -sine;
    const y: number = half === 0 ? sine : cosine;
    const blended: IPlantingYawBlended = {
      x: 0,
      y: amount * (w < 0 ? -y : y),
      z: 0,
      w: 1 - amount + amount * (w < 0 ? -w : w),
    };
    const length: number = Math.sqrt(
      blended.y * blended.y + blended.w * blended.w,
    );
    return { x: 0, y: blended.y / length, z: 0, w: blended.w / length };
  }

  /**
   * Admit a typed cluster's region, positive scale intervals, safe seed and
   * bounded member/attempt counts. It does not prove all requested placements
   * fit; arrangement returns explicit rejected slots when sampling cannot
   * satisfy spacing.
   */
  export function validatePlantingCluster(
    props: IAutoMovieValidatePlantingCluster.IProps,
  ): IAutoMovieValidation {
    const { cluster }: typeof props = props;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    AutoMovieEngineSoftBody.validateSoftInteger(
      out,
      `${root}.count`,
      "member count",
      cluster.count,
      1,
      AutoMovieEnginePlantingMaxMembers,
    );
    AutoMovieEngineSoftBody.validateSoftVector(out, `${root}.anchor`, cluster.anchor);
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.extent.x`,
      "extent x",
      cluster.extent.x,
      0,
      false,
      Infinity,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.extent.z`,
      "extent z",
      cluster.extent.z,
      0,
      false,
      Infinity,
    );
    const seed: number = Math.trunc(cluster.seed);
    if (seed !== cluster.seed || Math.abs(seed) > Number.MAX_SAFE_INTEGER)
      out.push(
        "type",
        `${root}.seed`,
        "cluster seed must be a safe integer",
        cluster.seed,
      );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.minSpacing`,
      "minimum spacing",
      cluster.minSpacing,
      0,
      false,
      Infinity,
    );
    AutoMovieEngineSoftBody.validateSoftInteger(
      out,
      `${root}.attempts`,
      "placement attempts",
      cluster.attempts,
      1,
      AutoMovieEnginePlantingMaxAttempts,
    );
    for (const axis of ["x", "y", "z"] as const) {
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${root}.scale.min.${axis}`,
        `minimum scale ${axis}`,
        cluster.scale.min[axis],
        0,
        true,
        Infinity,
      );
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${root}.scale.max.${axis}`,
        `maximum scale ${axis}`,
        cluster.scale.max[axis],
        cluster.scale.min[axis],
        false,
        Infinity,
      );
    }
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.yawJitter`,
      "yaw jitter",
      cluster.yawJitter,
      0,
      false,
      1,
    );

    return out.toValidation();
  }

  /**
   * Validate a typed planting recipe's scalar law, child identities, pruning
   * and emission budgets.
   */
  export function validatePlantingDomain(
    props: IAutoMovieValidatePlantingDomain.IProps,
  ): IAutoMovieValidation {
    const { domain }: typeof props = props;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    if (domain.version !== 1)
      out.push(
        "type",
        `${root}.version`,
        `planting schema version must be 1, but was ${String(domain.version)}`,
        domain.version,
      );
    if (domain.units !== "meter")
      out.push(
        "type",
        `${root}.units`,
        `planting units must be "meter", but was ${String(domain.units)}`,
        domain.units,
      );

    const seed: number = Math.trunc(domain.seed);
    if (seed !== domain.seed || Math.abs(seed) > Number.MAX_SAFE_INTEGER)
      out.push(
        "type",
        `${root}.seed`,
        "planting seed must be a safe integer",
        domain.seed,
      );

    const structure: IAutoMoviePlantingStructure = domain.structure;
    AutoMovieEngineSoftBody.validateSoftInteger(
      out,
      `${root}.structure.levels`,
      "branching levels",
      structure.levels,
      1,
      AutoMovieEnginePlantingMaxLevels,
    );
    direction(out, `${root}.structure.axis`, "trunk axis", structure.axis);
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.structure.length`,
      "trunk length",
      structure.length,
      0,
      true,
      Infinity,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.structure.radius`,
      "trunk radius",
      structure.radius,
      0,
      true,
      Infinity,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.structure.lengthRatio`,
      "length ratio",
      structure.lengthRatio,
      0,
      true,
      1,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.structure.radiusRatio`,
      "radius ratio",
      structure.radiusRatio,
      0,
      true,
      1,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.structure.directionJitter`,
      "direction jitter",
      structure.directionJitter,
      0,
      false,
      1,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.structure.lengthJitter`,
      "length jitter",
      structure.lengthJitter,
      0,
      false,
      1,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.structure.gravitropism`,
      "gravitropism",
      structure.gravitropism,
      -1,
      false,
      1,
    );
    if (structure.children.length === 0)
      out.push(
        "type",
        `${root}.structure.children`,
        "a branching law must declare at least one child, or the recursion has nothing to do",
        structure.children.length,
      );
    if (structure.children.length > AutoMovieEnginePlantingMaxChildren)
      out.push(
        "range",
        `${root}.structure.children`,
        `a branch may bear at most ${AutoMovieEnginePlantingMaxChildren} children, but declared ${structure.children.length}`,
        structure.children.length,
        structure.children.length - AutoMovieEnginePlantingMaxChildren,
      );
    const childIds: Set<string> = new Set<string>();
    structure.children.forEach(
      (child: IAutoMoviePlantingChild, index: number): void => {
        const path: string = `${root}.structure.children[${index}]`;
        AutoMovieEngineSoftBody.validateSoftIdentity(out, path, "child", child.id, childIds);
        direction(out, `${path}.direction`, "child direction", child.direction);
        AutoMovieEngineSoftBody.validateSoftNumeric(out, `${path}.offset`, "child offset", child.offset, 0, false, 1);
      },
    );

    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.growth.stage`,
      "growth stage",
      domain.growth.stage,
      0,
      false,
      1,
    );
    AutoMovieEngineSoftBody.validateSoftNumeric(
      out,
      `${root}.growth.onset`,
      "growth onset",
      domain.growth.onset,
      0,
      false,
      1,
    );
    const spanned: number = domain.growth.onset * (structure.levels - 1);
    if (spanned >= 1)
      out.push(
        "range",
        `${root}.growth.onset`,
        `onset * (levels - 1) must stay below 1, or the deepest level could never emerge, but it is ${spanned}`,
        domain.growth.onset,
        spanned - 1,
      );

    if (domain.pruning.kind === "box") {
      AutoMovieEngineSoftBody.validateSoftVector(out, `${root}.pruning.min`, domain.pruning.min);
      AutoMovieEngineSoftBody.validateSoftVector(out, `${root}.pruning.max`, domain.pruning.max);
      for (const axis of ["x", "y", "z"] as const)
        if (domain.pruning.max[axis] <= domain.pruning.min[axis])
          out.push(
            "range",
            `${root}.pruning.max.${axis}`,
            `pruning box max ${axis} must be strictly above its min (${domain.pruning.min[axis]})`,
            domain.pruning.max[axis],
          );
    } else if (domain.pruning.kind === "sphere") {
      AutoMovieEngineSoftBody.validateSoftVector(out, `${root}.pruning.center`, domain.pruning.center);
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${root}.pruning.radius`,
        "pruning radius",
        domain.pruning.radius,
        0,
        true,
        Infinity,
      );
    }

    if (domain.foliage !== null) {
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${root}.foliage.density`,
        "foliage density",
        domain.foliage.density,
        0,
        true,
        Infinity,
      );
      AutoMovieEngineSoftBody.validateSoftInteger(
        out,
        `${root}.foliage.minLevel`,
        "foliage minimum level",
        domain.foliage.minLevel,
        0,
        AutoMovieEnginePlantingMaxLevels,
      );
      for (const axis of ["x", "y", "z"] as const)
        AutoMovieEngineSoftBody.validateSoftNumeric(
          out,
          `${root}.foliage.size.${axis}`,
          `leaf size ${axis}`,
          domain.foliage.size[axis],
          0,
          true,
          Infinity,
        );
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${root}.foliage.scaleJitter`,
        "leaf scale jitter",
        domain.foliage.scaleJitter,
        0,
        false,
        1,
      );
      AutoMovieEngineSoftBody.validateSoftNumeric(
        out,
        `${root}.foliage.rollJitter`,
        "leaf roll jitter",
        domain.foliage.rollJitter,
        0,
        false,
        1,
      );
    }

    AutoMovieEngineSoftBody.validateSoftInteger(
      out,
      `${root}.budget.maxBranches`,
      "branch cap",
      domain.budget.maxBranches,
      1,
      AutoMovieEnginePlantingMaxBranches,
    );
    AutoMovieEngineSoftBody.validateSoftInteger(
      out,
      `${root}.budget.maxLeaves`,
      "leaf cap",
      domain.budget.maxLeaves,
      0,
      AutoMovieEnginePlantingMaxLeaves,
    );
    // Guarded by the level range above: the worst case is counted by walking the
    // levels, so an out-of-range depth is refused before anything walks it.
    if (
      structure.levels >= 1 &&
      structure.levels <= AutoMovieEnginePlantingMaxLevels &&
      Math.floor(structure.levels) === structure.levels
    ) {
      const budget: IAutoMoviePlantingBudget = plantingBudget({ domain });
      const branchCap: number = domain.budget.maxBranches;
      if (
        Math.floor(branchCap) === branchCap &&
        Math.abs(branchCap) <= Number.MAX_SAFE_INTEGER &&
        budget.worstCaseBranches > branchCap
      )
        out.push(
          "range",
          `${root}.budget.maxBranches`,
          `the declared branching law grows ${budget.worstCaseBranches} segments unpruned, which its own cap of ${domain.budget.maxBranches} refuses`,
          branchCap,
          budget.worstCaseBranches - branchCap,
        );
      // The leaf cap is refused here for the same reason the branch cap is: it is
      // enforced by throwing while blades are emitted, and a derivation that
      // throws inside a binding's own validation is a crash where a violation was
      // asked for. A recipe with no foliage rule bears nothing, so there is no
      // emission to bound and the cap is only its own range check's business.
      if (
        domain.foliage !== null &&
        budget.worstCaseLeaves > domain.budget.maxLeaves
      )
        out.push(
          "range",
          `${root}.budget.maxLeaves`,
          `the declared foliage rule bears ${budget.worstCaseLeaves} blades on an unpruned structure, which its own cap of ${domain.budget.maxLeaves} refuses`,
          domain.budget.maxLeaves,
          budget.worstCaseLeaves - domain.budget.maxLeaves,
        );
    }

    return out.toValidation();
  }

  /**
   * Join planting recipes, clusters and installation references, then inspect
   * member canopy bounds in authored rooms.
   */
  export function validatePlantingInstallations(
    props: IAutoMovieValidatePlantingInstallations.IProps,
  ): IAutoMovieValidation {
    const { environment, installations, clusters, domains }: typeof props = props;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    const spaces: Map<string, IAutoMovieBuiltSpace> = new Map(
      environment.spaces.map(
        (space: IAutoMovieBuiltSpace): [string, IAutoMovieBuiltSpace] => [
          space.id,
          space,
        ],
      ),
    );
    const elements: Set<string> = new Set(
      environment.elements.map(
        (element: IAutoMovieBuiltElement): string => element.id,
      ),
    );
    const boundaries: Set<string> = new Set(
      environment.boundaries.map(
        (boundary: IAutoMovieBuiltBoundary): string => boundary.id,
      ),
    );
    const surfaces: Set<string> = new Set(
      environment.surfaces.map(
        (surface: IAutoMovieBuiltSurface): string => surface.surface.id,
      ),
    );
    const byCluster: Map<string, IAutoMoviePlantingCluster> = new Map(
      clusters.map(
        (
          cluster: IAutoMoviePlantingCluster,
        ): [string, IAutoMoviePlantingCluster] => [cluster.id, cluster],
      ),
    );
    const byDomain: Map<string, IAutoMoviePlantingDomain> = new Map(
      domains.map(
        (
          domain: IAutoMoviePlantingDomain,
        ): [string, IAutoMoviePlantingDomain] => [domain.id, domain],
      ),
    );
    const byFluid: Map<string, IAutoMovieFluidDomain> = new Map(
      (props.fluidDomains ?? []).map(
        (domain: IAutoMovieFluidDomain): [string, IAutoMovieFluidDomain] => [
          domain.id,
          domain,
        ],
      ),
    );

    const seenDomains: Set<string> = new Set<string>();
    domains.forEach((domain: IAutoMoviePlantingDomain, index: number): void => {
      if (seenDomains.has(domain.id))
        out.push(
          "type",
          `${root}.domains[${index}].id`,
          `planting recipe id "${domain.id}" is duplicated`,
          domain.id,
        );
      seenDomains.add(domain.id);
      repath(
        out,
        `${root}.domains[${index}]`,
        validatePlantingDomain({ domain }),
      );
    });

    const seenClusters: Set<string> = new Set<string>();
    clusters.forEach(
      (cluster: IAutoMoviePlantingCluster, index: number): void => {
        const path: string = `${root}.clusters[${index}]`;
        if (seenClusters.has(cluster.id))
          out.push(
            "type",
            `${path}.id`,
            `planting cluster id "${cluster.id}" is duplicated`,
            cluster.id,
          );
        seenClusters.add(cluster.id);
        repath(out, path, validatePlantingCluster({ cluster }));
        if (!byDomain.has(cluster.domain))
          out.push(
            "type",
            `${path}.domain`,
            `planting recipe "${cluster.domain}" was not supplied with this binding`,
            cluster.domain,
          );
      },
    );

    const seenInstallations: Set<string> = new Set<string>();
    const placedClusters: Map<string, string> = new Map<string, string>();
    installations.forEach(
      (installation: IAutoMoviePlantingInstallation, index: number): void => {
        const path: string = `${root}.installations[${index}]`;
        if (seenInstallations.has(installation.id))
          out.push(
            "type",
            `${path}.id`,
            `planting installation id "${installation.id}" is duplicated`,
            installation.id,
          );
        seenInstallations.add(installation.id);

        if (installation.environment !== environment.id)
          out.push(
            "type",
            `${path}.environment`,
            `planting installation must cite its owning built environment "${environment.id}"`,
            installation.environment,
          );

        const space: IAutoMovieBuiltSpace | undefined = spaces.get(
          installation.space,
        );
        if (space === undefined)
          out.push(
            "type",
            `${path}.space`,
            `logical space "${installation.space}" does not resolve in built environment "${environment.id}"`,
            installation.space,
          );

        const support: IAutoMoviePlantingSupport = installation.support;
        if (support.kind === "surface" && !surfaces.has(support.surface))
          out.push(
            "type",
            `${path}.support.surface`,
            `support patch "${support.surface}" does not resolve in built environment "${environment.id}"`,
            support.surface,
          );
        if (support.kind === "element" && !elements.has(support.element))
          out.push(
            "type",
            `${path}.support.element`,
            `support element "${support.element}" does not resolve in built environment "${environment.id}"`,
            support.element,
          );
        if (support.kind === "boundary" && !boundaries.has(support.boundary))
          out.push(
            "type",
            `${path}.support.boundary`,
            `support boundary "${support.boundary}" does not resolve in built environment "${environment.id}"`,
            support.boundary,
          );
        // A green wall is trained against something upright. A floor patch is a
        // support for a pot, never for a wall of planting, and accepting one would
        // let a facade garden be authored lying on the ground.
        if (installation.kind === "green-wall" && support.kind === "surface")
          out.push(
            "type",
            `${path}.support`,
            "a green wall must be trained against a boundary or an element, not carried by a floor patch",
            support.kind,
          );

        const irrigation: IAutoMoviePlantingIrrigation | null =
          installation.irrigation;
        if (irrigation !== null) {
          if (!elements.has(irrigation.port))
            out.push(
              "type",
              `${path}.irrigation.port`,
              `irrigation port "${irrigation.port}" does not resolve in built environment "${environment.id}"`,
              irrigation.port,
            );
          if (irrigation.demandLitresPerDay <= 0)
            out.push(
              "range",
              `${path}.irrigation.demandLitresPerDay`,
              "irrigation demand must be strictly positive",
              irrigation.demandLitresPerDay,
            );
        }
        const aquatic: boolean = installation.kind === "aquatic";
        const submerged: string | null =
          irrigation === null ? null : irrigation.fluidDomain;
        if (aquatic && submerged === null)
          out.push(
            "type",
            `${path}.irrigation`,
            "aquatic planting must cite the fluid domain its roots stand in",
            irrigation,
          );
        if (aquatic === false && submerged !== null)
          out.push(
            "type",
            `${path}.irrigation.fluidDomain`,
            "only aquatic planting may cite a fluid domain",
            submerged,
          );
        const water: IAutoMovieFluidDomain | undefined =
          submerged === null ? undefined : byFluid.get(submerged);
        if (submerged !== null && water === undefined)
          out.push(
            "type",
            `${path}.irrigation.fluidDomain`,
            `fluid domain "${submerged}" was not supplied with this binding`,
            submerged,
          );

        // A cluster is a world-space arrangement, so a second installation placing
        // it does not put a second bed anywhere: it draws the same members twice,
        // at the same coordinates, and charges a render budget for both.
        const placedBy: string | undefined = placedClusters.get(
          installation.cluster,
        );
        if (placedBy !== undefined)
          out.push(
            "type",
            `${path}.cluster`,
            `planting cluster "${installation.cluster}" is already placed by installation "${placedBy}"`,
            installation.cluster,
          );
        else placedClusters.set(installation.cluster, installation.id);

        const cluster: IAutoMoviePlantingCluster | undefined = byCluster.get(
          installation.cluster,
        );
        if (cluster === undefined) {
          out.push(
            "type",
            `${path}.cluster`,
            `planting cluster "${installation.cluster}" was not supplied with this binding`,
            installation.cluster,
          );
          return;
        }
        if (validatePlantingCluster({ cluster }).success === false) return;
        const arrangement: IAutoMoviePlantingArrangement =
          arrangePlantingCluster(cluster);
        // The canopy is checked, not only the rooting point. A bed whose members
        // all stand inside the room while their crowns grow through its wall is
        // exactly the collision this binding exists to catch, and testing one point
        // per member would report it clean. The recipe is derived once and its
        // corner box is carried through each member's own transform.
        const recipe: IAutoMoviePlantingDomain | undefined = byDomain.get(
          cluster.domain,
        );
        const canopy: IAutoMovieSoftBounds | null =
          recipe !== undefined &&
          validatePlantingDomain({ domain: recipe }).success === true
            ? (growPlanting(recipe).bounds ?? null)
            : null;
        for (const placement of arrangement.placements) {
          const outside: IAutoMovieVector3 | undefined =
            space !== undefined && AutoMovieEngineBuiltEnvironment.spaceStatesVolume(space)
              ? [
                  placement.translation,
                  ...(canopy === null ? [] : corners(canopy, placement)),
                ].find(
                  (point: IAutoMovieVector3): boolean =>
                    AutoMovieEngineBuiltEnvironment.environmentContainsPoint(
                      environment,
                      installation.space,
                      point,
                    ) === false,
                )
              : undefined;
          if (outside !== undefined) {
            out.push(
              "type",
              `${path}.cluster`,
              `member "${placement.id}" reaches outside space "${installation.space}"`,
              outside,
            );
            break;
          }
          if (water === undefined) continue;
          const level: number | null = freeSurfaceAt(
            water,
            placement.translation,
          );
          if (level === null) {
            out.push(
              "type",
              `${path}.irrigation.fluidDomain`,
              `fluid domain "${water.id}" states no free surface under member "${placement.id}"`,
              placement.translation,
            );
            break;
          }
          if (placement.translation.y > level) {
            out.push(
              "range",
              `${path}.irrigation.fluidDomain`,
              `aquatic member "${placement.id}" is rooted above the free surface of "${water.id}" at ${level}`,
              placement.translation.y,
              placement.translation.y - level,
            );
            break;
          }
        }
      },
    );

    return out.toValidation();
  }
}

/*
 * The uniform-grid key one ground position falls in.
 *
 * The neighbourhood walk offsets the two integer indices rather than the two
 * coordinates: `floor((x + side)/side)` and `floor(x/side) + 1` are the same
 * rational number and not always the same double, and a neighbourhood that
 * misses a cell is a spacing rule that silently stops holding.
 */
function cell(side: number, x: number, z: number): [number, number] {
  return [Math.floor(x / side), Math.floor(z / side)];
}

/*
 * Whether an accepted member already stands closer than the minimum spacing.
 *
 * The grid side is the spacing itself, so a member within that distance can
 * only be in the candidate's own cell or one of the eight around it. Walking
 * those nine answers exactly what walking every member would under
 * representable-grid premises; visited bucket populations determine the cost,
 * which can grow with the size of an ungated or numerically degenerate bed.
 */
function crowded(
  occupied: Map<string, ICrowdedOccupiedEntryItem[]>,
  side: number,
  spacing: number,
  x: number,
  z: number,
): boolean {
  const [cx, cz]: [number, number] = cell(side, x, z);
  for (let dx: number = -1; dx <= 1; ++dx)
    for (let dz: number = -1; dz <= 1; ++dz) {
      const bucket: ICrowdedBucketItem[] | undefined = occupied.get(
        `${cx + dx},${cz + dz}`,
      );
      if (bucket === undefined) continue;
      for (const other of bucket) {
        const ox: number = other.x - x;
        const oz: number = other.z - z;
        if (ox * ox + oz * oz < spacing) return true;
      }
    }
  return false;
}

/*
 * One sample mapped into `[min, max]`.
 */
function between(min: number, max: number, sample: number): number {
  return min + (max - min) * sample;
}

interface IArrangePlantingClusterOccupiedEntryItem {
  x: number;
  z: number;
}

interface IArrangePlantingClusterBucketItem {
  x: number;
  z: number;
}

interface ICrowdedOccupiedEntryItem {
  x: number;
  z: number;
}

interface ICrowdedBucketItem {
  x: number;
  z: number;
}

/*
 * Leaves borne by one derived branch, in stable index order.
 *
 * The declared leaf cap is enforced **while** blades are emitted rather than
 * once the whole structure is derived. A density is leaves per metre and is
 * deliberately not capped — a moss is not a wrong plant — so a branch can ask
 * for more blades than the recipe allows, and a cap only checked afterwards
 * would be a cap the machine has to exhaust itself reaching.
 */
function bearLeaves(props: IBearLeavesProps): void {
  const foliage: IAutoMoviePlantingFoliage | null = props.domain.foliage;
  if (foliage === null || props.level < foliage.minLevel) return;
  const count: number = Math.floor(foliage.density * props.length);
  const align: IAutoMovieQuaternion = shortestArcFromUp(props.axis);
  for (let index: number = 0; index < count; ++index) {
    if (props.leaves.length >= props.domain.budget.maxLeaves)
      throw new Error(
        `planting "${props.domain.id}" exceeded its declared cap of ${props.domain.budget.maxLeaves} leaves`,
      );
    const along: number = ((index + 0.5) / count) * props.length;
    const roll: IAutoMovieQuaternion = AutoMovieEnginePlanting.plantingYaw(
      AutoMovieEngineMath.seededValue(
        props.domain.seed,
        props.key,
        SALT_LEAF_ROLL,
        index,
      ),
      foliage.rollJitter,
    );
    const factor: number = jitter(
      props.domain.seed,
      props.key,
      SALT_LEAF_SCALE,
      foliage.scaleJitter,
      index,
    );
    props.leaves.push({
      id: `${props.branch}:leaf#${index}`,
      branch: props.branch,
      translation: {
        x: props.base.x + props.axis.x * along,
        y: props.base.y + props.axis.y * along,
        z: props.base.z + props.axis.z * along,
      },
      // Roll first in the leaf's own frame, then align that frame's `+y` to the
      // branch: composing the other way would spin the blade about world `+y`
      // and a drooping branch would carry a fan of leaves in the wrong plane.
      rotation: AutoMovieEngineQuaternion.multiply(align, roll),
      scale: {
        x: foliage.size.x * factor,
        y: foliage.size.y * factor,
        z: foliage.size.z * factor,
      },
    });
  }
}

/*
 * The world axis one child grows along.
 */
function childAxis(
  domain: IAutoMoviePlantingDomain,
  parent: IAutoMovieVector3,
  local: IAutoMovieVector3,
  key: number,
): IAutoMovieVector3 {
  const frame: IChildAxisFrame = perpendicularFrame(parent);
  const directed: IAutoMovieVector3 = unitOr(
    {
      x: frame.u.x * local.x + parent.x * local.y + frame.v.x * local.z,
      y: frame.u.y * local.x + parent.y * local.y + frame.v.y * local.z,
      z: frame.u.z * local.x + parent.z * local.y + frame.v.z * local.z,
    },
    parent,
  );
  const bias: number = domain.structure.gravitropism;
  const weight: number = bias < 0 ? -bias : bias;
  const pull: number = bias > 0 ? -1 : 1;
  const bent: IAutoMovieVector3 = unitOr(
    {
      x: directed.x * (1 - weight),
      y: directed.y * (1 - weight) + pull * weight,
      z: directed.z * (1 - weight),
    },
    parent,
  );
  const spread: number = domain.structure.directionJitter;
  return unitOr(
    {
      x:
        bent.x +
        spread *
          (2 *
            AutoMovieEngineMath.seededValue(
              domain.seed,
              key,
              SALT_DIRECTION,
              0,
            ) -
            1),
      y:
        bent.y +
        spread *
          (2 *
            AutoMovieEngineMath.seededValue(
              domain.seed,
              key,
              SALT_DIRECTION,
              1,
            ) -
            1),
      z:
        bent.z +
        spread *
          (2 *
            AutoMovieEngineMath.seededValue(
              domain.seed,
              key,
              SALT_DIRECTION,
              2,
            ) -
            1),
    },
    bent,
  );
}

/*
 * A deterministic orthonormal pair perpendicular to one unit axis.
 *
 * Duff et al., "Building an Orthonormal Basis, Revisited" (JCGT 2017). The sign
 * trick is what keeps `sign + axis.z` away from zero for every unit axis, so
 * the signed frame remains deterministic across all unit directions; its sign
 * branch is not globally continuous.
 */
function perpendicularFrame(
  axis: IAutoMovieVector3,
): IPerpendicularFrameResult {
  const sign: number = axis.z >= 0 ? 1 : -1;
  const a: number = -1 / (sign + axis.z);
  const b: number = axis.x * axis.y * a;
  return {
    u: {
      x: 1 + sign * axis.x * axis.x * a,
      y: sign * b,
      z: -sign * axis.x,
    },
    v: { x: b, y: sign + axis.y * axis.y * a, z: -axis.y },
  };
}

/*
 * The shortest-arc rotation carrying `+y` onto one unit direction.
 */
function shortestArcFromUp(direction: IAutoMovieVector3): IAutoMovieQuaternion {
  const x: number = direction.z;
  const z: number = -direction.x;
  const w: number = 1 + direction.y;
  const length: number = Math.sqrt(x * x + z * z + w * w);
  // Exactly antiparallel: every axis perpendicular to `y` is a shortest arc, so
  // the choice is stated instead of being whichever one a normalization of zero
  // happened to produce.
  if (length === 0) return { x: 1, y: 0, z: 0, w: 0 };
  return { x: x / length, y: 0, z: z / length, w: w / length };
}

/*
 * One symmetric multiplicative jitter in `[1 − amount, 1 + amount)`.
 */
function jitter(
  seed: number,
  key: number,
  salt: number,
  amount: number,
  index: number = 0,
): number {
  return (
    1 +
    amount * (2 * AutoMovieEngineMath.seededValue(seed, key, salt, index) - 1)
  );
}

/*
 * A unit vector, or the stated fallback when the input has no length.
 */
function unitOr(
  value: IAutoMovieVector3,
  fallback: IAutoMovieVector3,
): IAutoMovieVector3 {
  const length: number = Math.sqrt(
    value.x * value.x + value.y * value.y + value.z * value.z,
  );
  if (length === 0) return fallback;
  return { x: value.x / length, y: value.y / length, z: value.z / length };
}

interface IGrowPlantingEmitProps {
  id: string;
  parent: string | null;
  level: number;
  key: number;
  base: IAutoMovieVector3;
  axis: IAutoMovieVector3;
  fullLength: number;
  radiusStart: number;
}

interface IGrowPlantingTip {
  x: number;
  y: number;
  z: number;
}

interface IGrowPlantingEnd {
  x: number;
  y: number;
  z: number;
}

interface IBearLeavesProps {
  domain: IAutoMoviePlantingDomain;
  branch: string;
  level: number;
  key: number;
  base: IAutoMovieVector3;
  axis: IAutoMovieVector3;
  length: number;
  leaves: IAutoMoviePlantingLeaf[];
}

interface IChildAxisFrame {
  u: IAutoMovieVector3;
  v: IAutoMovieVector3;
}

interface IPerpendicularFrameResult {
  u: IAutoMovieVector3;
  v: IAutoMovieVector3;
}

interface IPlantingYawBlended {
  x: number;
  y: number;
  z: number;
  w: number;
}

/*
 * A non-zero finite direction vector.
 */
function direction(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  value: IAutoMovieVector3,
): void {
  AutoMovieEngineSoftBody.validateSoftVector(out, path, value);
  if (value.x * value.x + value.y * value.y + value.z * value.z === 0)
    out.push("type", path, `${label} must be a non-zero vector`, value);
}

/*
 * Re-path one nested validation onto the address the binding knows it by.
 */
function repath(
  out: IAutoMovieViolationCollector,
  path: string,
  validation: IAutoMovieValidation,
): void {
  if (validation.success === true) return;
  for (const item of validation.violations)
    out.items.push({ ...item, path: item.path.replace("$input", path) });
}

/*
 * The eight corners of one derived canopy, carried into world space by one
 * member's own transform.
 *
 * The recipe's bounds are in the recipe's frame with the trunk's base at the
 * origin, so every corner is rotated by the member's unit quaternion, scaled
 * per axis, and translated. A rotated box therefore widens rather than being
 * silently re-fitted, exactly as a staged prop's clearance volume does.
 */
function corners(
  bounds: ICornersBounds,
  placement: IAutoMoviePlantingPlacement,
): IAutoMovieVector3[] {
  const {
    x: qx,
    y: qy,
    z: qz,
    w: qw,
  }: typeof placement.rotation = placement.rotation;
  const out: IAutoMovieVector3[] = [];
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        const sx: number = x * placement.scale.x;
        const sy: number = y * placement.scale.y;
        const sz: number = z * placement.scale.z;
        // q * v * q⁻¹, written as the cross-product form so no matrix has to be
        // built for eight points.
        const tx: number = 2 * (qy * sz - qz * sy);
        const ty: number = 2 * (qz * sx - qx * sz);
        const tz: number = 2 * (qx * sy - qy * sx);
        out.push({
          x: placement.translation.x + sx + qw * tx + qy * tz - qz * ty,
          y: placement.translation.y + sy + qw * ty + qz * tx - qx * tz,
          z: placement.translation.z + sz + qw * tz + qx * ty - qy * tx,
        });
      }
  return out;
}

/*
 * The free-surface elevation of one fluid domain under a world point, or `null`
 * when that domain cannot answer for the point at all.
 *
 * Read from the authored bed and depth rather than from a solve: a binding is a
 * statement about the design, and integrating a pond to decide whether a reed
 * is planted in it would make the answer depend on a shot second nobody named.
 *
 * A point outside the lattice or a cell missing either sample has no stated
 * free surface.
 */
function freeSurfaceAt(
  domain: IAutoMovieFluidDomain,
  point: IFreeSurfaceAtPoint,
): number | null {
  const column: number = Math.floor(
    (point.x - domain.grid.origin.x) / domain.grid.cellX,
  );
  const row: number = Math.floor(
    (point.z - domain.grid.origin.z) / domain.grid.cellZ,
  );
  if (column < 0 || column >= domain.grid.columns) return null;
  if (row < 0 || row >= domain.grid.rows) return null;
  const cell: number = row * domain.grid.columns + column;
  const bed: number | undefined = domain.bed[cell];
  const depth: number | undefined = domain.depth[cell];
  return bed === undefined || depth === undefined
    ? null
    : domain.grid.origin.y + bed + depth;
}

interface ICornersBounds {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface IFreeSurfaceAtPoint {
  x: number;
  y: number;
  z: number;
}
