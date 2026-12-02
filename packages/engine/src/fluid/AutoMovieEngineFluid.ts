import type {
  IAutoMovieFluidBudget,
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieFluidSurfaceGeometry,
  IAutoMovieLowerWaterFeature,
  IAutoMovieSampleFluidSpray,
  IAutoMovieValidateFluidDomain,
  IAutoMovieValidateWaterFeatures,
  IAutoMovieValidation,
  IAutoMovieWaterFeatureFrame,
  IAutoMovieVector3,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSprayParticle,
  IAutoMovieViolationCollector,
  IAutoMovieFluidSource,
  IAutoMovieFluidDrain,
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltBoundary,
  IAutoMovieWaterFeature,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineValidation } from "../validation/AutoMovieEngineValidation";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineFluidMaxCells } from "./AutoMovieEngineFluidMaxCells";
import { AutoMovieEngineFluidMaxSteps } from "./AutoMovieEngineFluidMaxSteps";
import { AutoMovieEngineFluidMaxFlows } from "./AutoMovieEngineFluidMaxFlows";
import { AutoMovieEngineFluidMaxSprays } from "./AutoMovieEngineFluidMaxSprays";
import { AutoMovieEngineFluidMaxSprayParticles } from "./AutoMovieEngineFluidMaxSprayParticles";
import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";

/*
 * Domain salts separate the three seeded component samples without retaining a
 * random stream.
 */
const JITTER_X: number = 0x73707278;

/*
 * Y component salt used with the same emitter seed and spawn index.
 */
const JITTER_Y: number = 0x73707279;

/*
 * Z component salt used with the same emitter seed and spawn index.
 */
const JITTER_Z: number = 0x7370727a;

/** Canonical diagnostics for deterministic shallow-water domains. */
export namespace AutoMovieEngineFluid {
  /**
   * The domain's gravity-wave Courant expression `dt * sqrt(g * H) * sqrt(1/dx²
   * + 1/dz²)`, with H the solver's design referenceDepth.
   *
   * `validateFluidDomain` compares this number with `1` at the declared design
   * depth, and `fluidDomainBudget` reports it without admission. Initial depth
   * is checked against that design depth, but later inflow can exceed it
   * without another Courant check.
   *
   * Pass positive timestep, gravity, design depth and cell dimensions. Extreme
   * inputs are scaled before combining their magnitudes. The final number
   * rounds to zero or `Infinity` at the limits of binary64.
   */
  export function fluidCourantNumber(domain: IAutoMovieFluidDomain): number {
    const { fixedStepDuration: dt, gravity, referenceDepth } = domain.solver;
    const { cellX, cellZ } = domain.grid;
    const minimum: number = Math.min(dt, gravity, referenceDepth, cellX, cellZ);
    const maximum: number = Math.max(dt, gravity, referenceDepth, cellX, cellZ);
    // At most three powers of this input scale contribute to the expression.
    // This range keeps the direct intermediate products and quotients normal.
    const directLimit: number = 2 ** 128;
    if (
      minimum <= 0 ||
      Math.abs(maximum) === Infinity ||
      (minimum >= 1 / directLimit && maximum <= directLimit)
    )
      return (
        dt *
        Math.sqrt(gravity * referenceDepth) *
        Math.sqrt(1 / (cellX * cellX) + 1 / (cellZ * cellZ))
      );

    // Factor the reciprocal norm by the shortest cell side. The remaining
    // directional factor lies between one and sqrt(2).
    const shortest: number = Math.min(cellX, cellZ);
    const longest: number = Math.max(cellX, cellZ);
    const rootGravity: number = Math.sqrt(gravity);
    const rootDepth: number = Math.sqrt(referenceDepth);
    const clockPower: number = binaryExponent(dt);
    const gravityPower: number = binaryExponent(rootGravity);
    const depthPower: number = binaryExponent(rootDepth);
    const spacingPower: number = binaryExponent(shortest);
    const wave: number =
      (dt / 2 ** clockPower) *
      (rootGravity / 2 ** gravityPower) *
      (rootDepth / 2 ** depthPower);
    const coefficient: number =
      (wave / (shortest / 2 ** spacingPower)) * Math.hypot(1, shortest / longest);

    // Restore the combined scale in two powers to retain subnormal results.
    const exponent: number =
      clockPower + gravityPower + depthPower - spacingPower;
    const shift: number = Math.max(-1022, Math.min(1023, exponent));
    return coefficient * 2 ** (exponent - shift) * 2 ** shift;
  }

  /**
   * Declared lattice, state-payload and spray counts derived from one fluid
   * domain.
   *
   * No step is integrated. `measureRenderSimulation` consumes the cell count
   * and spray cap; `validateFluidDomain` separately enforces authored
   * population budgets. The `courant` field uses the same calculation as the
   * validator. Estimates from an unvalidated record can be nonfinite.
   *
   * `stateBytes` counts eight bytes per depth or face velocity, excluding
   * JavaScript array/object overhead, solver scratch arrays, surface buffers
   * and spray storage. `worstCaseCellUpdates` is cells times maxSteps for one
   * maximum seek, excluding face/flow work and repeated stateless seeks.
   */
  export function fluidDomainBudget(
    domain: IAutoMovieFluidDomain,
  ): IAutoMovieFluidBudget {
    const cells: number = domain.grid.columns * domain.grid.rows;
    const faces: number =
      (domain.grid.columns + 1) * domain.grid.rows +
      domain.grid.columns * (domain.grid.rows + 1);
    let sprayParticleCap: number = 0;
    for (const spray of domain.sprays) sprayParticleCap += spray.maxParticles;
    return {
      domain: domain.id,
      cells,
      faces,
      stateBytes: 8 * (cells + faces),
      maxSteps: domain.solver.maxSteps,
      worstCaseCellUpdates: cells * domain.solver.maxSteps,
      sprayParticleCap,
      courant: fluidCourantNumber(domain),
    };
  }

  /**
   * A 32-bit FNV-1a digest of selected fluid-state numbers, as eight lowercase
   * hex digits.
   *
   * The bytes are the little-endian IEEE-754 doubles of step, every depth,
   * every x and z face velocity, then the volume, source, drain and outflow
   * ledgers, in that order; domain, time and array lengths are omitted. Equal
   * serialized sequences hash alike, and a mismatch identifies a difference in
   * that sequence. A match cannot prove state identity: the 32-bit hash
   * collides, omitted fields are invisible, and array partition boundaries are
   * not encoded. No collision probability is established for this workload.
   *
   * Signed zero is serialized distinctly. DataView serializes the JavaScript
   * Number value; NaN payload preservation across runtimes is not guaranteed,
   * and this helper performs no finite-state admission.
   */
  export function fluidStateDigest(state: IAutoMovieFluidState): string {
    const view: DataView = new DataView(new ArrayBuffer(8));
    let hash: number = 0x811c9dc5;
    /*
     * Serialize one Number into the reused eight-byte view and fold its bytes in
     * order into the call-local unsigned hash; constant work retains no per-value
     * history.
     */
    function absorb(value: number): void {
      view.setFloat64(0, value, true);
      for (let byte: number = 0; byte < 8; ++byte) {
        hash = (hash ^ view.getUint8(byte)) >>> 0;
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
    }
    absorb(state.step);
    for (const value of state.depth) absorb(value);
    for (const value of state.velocityX) absorb(value);
    for (const value of state.velocityZ) absorb(value);
    absorb(state.volume);
    absorb(state.sourceVolume);
    absorb(state.drainVolume);
    absorb(state.outflowVolume);
    return hash.toString(16).padStart(8, "0");
  }

  /**
   * Derive the drawable free surface of one solved fluid state.
   *
   * Numerical mesh derivation belongs to the engine; the viewer copies these
   * attributes into Float32 buffers. That projection does not preserve every
   * binary64 bit or establish rendered pixel equality.
   *
   * One vertex per cell lies at its centre and world height origin.y + bed +
   * depth in row-major cell order. A quad is triangulated only when all four
   * corner cells have depth > solver.dryDepth and none is solid. Thus drained
   * or singleton-axis lattices have no triangles; nondegenerate X/Z spacing
   * gives counter-clockwise winding seen from above and a positive Y
   * cross-product component.
   *
   * Normals use `normalize(-dEta/dX, 1, -dEta/dZ)` from central differences,
   * one-sided differences at edges, and zero slope on a singleton axis. They do
   * not infer submerged/solid boundary slopes separately. Equal computed
   * elevations give flat normals when derived arithmetic is representable; a
   * singleton on one axis leaves the other axis's slope intact.
   *
   * IAutoMovieFluidSurface.flow is the per-cell average of its two x faces and
   * of its two z faces. The viewer uploads flow for supplied shaders; its
   * default material does not use it to animate ripples. UVs span [0, 1]
   * independently on each axis, or zero on a singleton. bounds measures only
   * triangle-referenced vertices and is null when no quad is drawn, even though
   * all cell vertices remain in the mesh.
   *
   * Throws for a mismatched state domain id. Matching ids do not validate
   * provenance, array lengths or finite fields; caller admission and a
   * compatible solved state are required. Extreme finite sums, slopes, squared
   * normal lengths and face averages have no finite-result gate.
   */

  export function fluidSurfaceGeometry(
    props: IAutoMovieFluidSurfaceGeometry.IProps,
  ): IAutoMovieFluidSurface {
    const domain: IAutoMovieFluidDomain = props.domain;
    const state: IAutoMovieFluidState = props.state;
    if (state.domain !== domain.id)
      throw new Error(
        `fluid domain "${domain.id}" cannot draw a surface from a state of "${state.domain}"`,
      );
    const columns: number = domain.grid.columns;
    const rows: number = domain.grid.rows;
    const dx: number = domain.grid.cellX;
    const dz: number = domain.grid.cellZ;
    const origin: IAutoMovieVector3 = domain.grid.origin;
    const dry: number = domain.solver.dryDepth;

    const elevation: Float64Array = new Float64Array(columns * rows);
    for (let cell: number = 0; cell < elevation.length; ++cell)
      elevation[cell] = domain.bed[cell] + state.depth[cell];

    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const flow: number[] = [];
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const cell: number = row * columns + column;
        positions.push(
          origin.x + (column + 0.5) * dx,
          origin.y + elevation[cell],
          origin.z + (row + 0.5) * dz,
        );
        const west: number = column > 0 ? column - 1 : column;
        const east: number = column < columns - 1 ? column + 1 : column;
        const south: number = row > 0 ? row - 1 : row;
        const north: number = row < rows - 1 ? row + 1 : row;
        const slopeX: number =
          east === west
            ? 0
            : (elevation[row * columns + east] -
                elevation[row * columns + west]) /
              ((east - west) * dx);
        const slopeZ: number =
          north === south
            ? 0
            : (elevation[north * columns + column] -
                elevation[south * columns + column]) /
              ((north - south) * dz);
        const length: number = Math.sqrt(slopeX * slopeX + 1 + slopeZ * slopeZ);
        normals.push(-slopeX / length, 1 / length, -slopeZ / length);
        uvs.push(
          columns > 1 ? column / (columns - 1) : 0,
          rows > 1 ? row / (rows - 1) : 0,
        );
        const westFace: number = row * (columns + 1) + column;
        const southFace: number = row * columns + column;
        flow.push(
          (state.velocityX[westFace] + state.velocityX[westFace + 1]) / 2,
          (state.velocityZ[southFace] + state.velocityZ[southFace + columns]) / 2,
        );
      }

    /*
     * Constant-work quad-corner predicate on borrowed admitted arrays; solidity
     * must be exactly false and depth exceed the solver's dry threshold. No extra
     * renderer cutoff or retained state is introduced.
     */
    function drawable(cell: number): boolean {
      return domain.solid[cell] === false && state.depth[cell] > dry;
    }
    const indices: number[] = [];
    for (let row: number = 0; row + 1 < rows; ++row)
      for (let column: number = 0; column + 1 < columns; ++column) {
        const here: number = row * columns + column;
        const ahead: number = here + columns;
        if (
          drawable(here) === false ||
          drawable(here + 1) === false ||
          drawable(ahead) === false ||
          drawable(ahead + 1) === false
        )
          continue;
        indices.push(here, ahead, here + 1, here + 1, ahead, ahead + 1);
      }

    const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (const index of indices) {
      const x: number = positions[index * 3];
      const y: number = positions[index * 3 + 1];
      const z: number = positions[index * 3 + 2];
      low.x = Math.min(low.x, x);
      low.y = Math.min(low.y, y);
      low.z = Math.min(low.z, z);
      high.x = Math.max(high.x, x);
      high.y = Math.max(high.y, y);
      high.z = Math.max(high.z, z);
    }
    return {
      domain: domain.id,
      step: state.step,
      mesh: { positions, normals, uvs, indices, skin: null },
      bounds: indices.length === 0 ? null : { min: low, max: high },
      flow,
    };
  }

  /**
   * Lower one bound water feature to its state, surface and spray at a shot
   * second.
   *
   * A static feature reads step zero and ignores time; flowing and simulated
   * use sampleFluidDomain's converted step for the shot second. The latter
   * modes use the same solve for unchanged domain/time, while static can
   * intentionally differ. The viewer records flowing as metadata; its stock
   * material does not consume that flag or flow vectors for animation.
   *
   * Throws for a feature/domain id mismatch and propagates child failures,
   * including a nonstatic mode's converted step past the declared budget. The
   * caller must run domain/binding admission, whose documented arithmetic and
   * containment gaps remain; lowering does not revalidate them.
   */

  export function lowerWaterFeature(
    props: IAutoMovieLowerWaterFeature.IProps,
  ): IAutoMovieWaterFeatureFrame {
    if (props.feature.domain !== props.domain.id)
      throw new Error(
        `water feature "${props.feature.id}" binds fluid domain "${props.feature.domain}", not "${props.domain.id}"`,
      );
    const state: IAutoMovieFluidState =
      props.feature.mode === "static"
        ? simulateFluidDomain(props.domain, 0)
        : sampleFluidDomain(props.domain, props.time);
    return {
      feature: props.feature.id,
      state,
      surface: fluidSurfaceGeometry({ domain: props.domain, state }),
      spray: sampleFluidSpray({
        domain: props.domain,
        state,
        cameraDistance: props.cameraDistance ?? 0,
      }),
    };
  }

  /**
   * Sample a fluid domain at a shot second using its fixed-step clock.
   *
   * The selected step is `floor(max(time, 0) / fixedStepSeconds + 1e-9)`. The
   * step-fraction allowance can advance a time just before a boundary as well
   * as compensate division roundoff; this is not an unconditional floor of the
   * original quotient. Equivalent converted steps use the same stateless solve
   * regardless of playback frame rate.
   *
   * A negative second reads step 0 for an admitted domain. A converted step
   * past the declared budget throws from `simulateFluidDomain`. Domain
   * admission and the integrator's numerical limits still apply.
   */

  export function sampleFluidDomain(
    domain: IAutoMovieFluidDomain,
    time: number,
  ): IAutoMovieFluidState {
    // The fixed clock has no ticks before its origin.
    const elapsed: number = time - Math.min(time, 0);
    return simulateFluidDomain(
      domain,
      Math.floor(elapsed / domain.solver.fixedStepDuration + 1e-9),
    );
  }

  /**
   * Sample the decorative spray of a fluid domain at one solved state.
   *
   * Decorative particles do not change depths or volume ledgers. The supplied
   * state and domain must have matching ids; that check alone does not
   * establish state provenance, array layout or finite fields.
   *
   * Particle i has nominal birth i / rate and age time - i / rate. Its position
   * is `p0 + direction * speed * age - gravity * age² / 2 * y`, where p0 is the
   * emitter cell's free surface in the supplied current state, shared by all
   * its particles. Historical spawn heights are not reconstructed. Direction
   * normalizes the axis, adds seeded per-component jitter scaled by spread,
   * then normalizes again.
   *
   * LOD keeps spawn indices divisible by `1 + floor(max(cameraDistance, 0) /
   * lodDistance)`; the maxParticles cap then keeps the newest survivors. This
   * assumes representable live-window and stride arithmetic.
   *
   * Particles are returned per emitter in declaration order and, for
   * representable indices, in increasing spawn order. LOD and caps are applied
   * in the CPU sample; this does not prove GPU display agreement.
   *
   * Throws for a mismatched state domain id or an unrepresentable LOD stride.
   * Negative distance uses the nearest LOD, and omitted distance defaults to
   * zero. The caller admits the domain before sampling.
   */

  export function sampleFluidSpray(
    props: IAutoMovieSampleFluidSpray.IProps,
  ): IAutoMovieFluidSpraySample {
    const domain: IAutoMovieFluidDomain = props.domain;
    const state: IAutoMovieFluidState = props.state;
    if (state.domain !== domain.id)
      throw new Error(
        `fluid domain "${domain.id}" cannot sample spray from a state of "${state.domain}"`,
      );
    const cameraDistance: number = props.cameraDistance ?? 0;
    const time: number = state.time;
    const particles: IAutoMovieFluidSprayParticle[] = [];
    for (const spray of domain.sprays)
      emit({ domain, state, spray, time, cameraDistance, particles });
    return { step: state.step, time, particles };
  }

  /**
   * Replay a caller-admitted fluid domain to one absolute step of its fixed
   * clock.
   *
   * ## The equations
   *
   * The Arakawa C grid stores depth h at cell centres over bed elevation b and
   * horizontal velocity on faces between cells. With free surface eta = b + h,
   * each step approximates:
   *
   * ```text
   *   ∂u/∂t = −g·∂η/∂x − k·u                  (x momentum, on x faces)
   *   ∂v/∂t = −g·∂η/∂z − k·v                  (z momentum, on z faces)
   *   ∂h/∂t = −∂(h·u)/∂x − ∂(h·v)/∂z + q      (continuity, at cell centres)
   * ```
   *
   * `k` is linear drag and `q` is the declared source/drain volume rate per
   * unit area. Momentum omits advection, so this gravity-wave approximation
   * does not resolve full Navier-Stokes flow or breaking waves.
   *
   * Continuity uses first-order upwind flux `u * h_donor * dz * dt` on x faces
   * and the analogous x-span expression on z faces. Each shared face enters
   * neighboring updates with opposite signs; sources, drains and open edges
   * supply the explicit ledger terms. Binary64 accumulation and the final depth
   * clamp can introduce balance error.
   *
   * ## Face and outflow rules
   *
   * - Equal computed `bed + depth` elevations give zero pressure difference. An
   *   unchanged lake also needs closed edges, no effective sources/drains and
   *   representable arithmetic; multiplying depth by area then dividing can
   *   round even with zero flux.
   * - Each cell's requested drain and face outflow is scaled against its
   *   pre-source held volume. One donor supplies each face's scale, preserving
   *   a shared face flux; sources are added afterward and do not fund this
   *   step's outgoing limiter.
   * - A side at or below dryDepth blocks the face when its computed elevation is
   *   at least the other side's elevation. Subthreshold depth is still part of
   *   that elevation.
   * - Wall edges and faces touching solid cells have zero velocity.
   * - Open edges use a dry ghost at the interior bed height. An inward velocity
   *   has a ghost donor and contributes zero volume; outward flux is recorded
   *   in outflowVolume.
   *
   * ## Stability
   *
   * The validator compares the gravity-wave Courant expression at
   * referenceDepth with one:
   *
   * ```text
   *   dt · √(g · referenceDepth) · √(1/dx² + 1/dz²) ≤ 1
   * ```
   *
   * `fluidCourantNumber` scales extreme operands before evaluating the bound.
   * Admission checks the authored design depth. Sources can raise the simulated
   * depth beyond that value during replay.
   *
   * ## Determinism
   *
   * Every call starts from the supplied depths with zero face velocities and
   * retains no inter-call state. Unchanged inputs and arithmetic therefore
   * follow the same operation order regardless of prior seeks. This is an
   * in-process replay property, not observed Windows/POSIX byte identity or a
   * GPU equivalence claim.
   *
   * The caller must run `validateFluidDomain`; replay does not repeat array,
   * scalar, flow-site or budget admission. Sources and drains use step-start
   * times in [start, end), with null end unbounded. A drain requests its full
   * step volume only when the pre-update free surface exceeds sillLevel; the
   * sill does not cap removal at that height.
   *
   * Drag divides the pressure-updated velocity by `1 + dt * drag`. For finite
   * positive damping this reduces magnitude without reversing sign; damping and
   * other intermediate products are not independently checked.
   *
   * A replay uses whole absolute steps within the domain's declared budget.
   * Each computed face velocity and depth update must fit in the field before
   * it is written. The depth clamp applies only after this check, so it cannot
   * turn an indeterminate update into an apparently dry cell.
   */

  export function simulateFluidDomain(
    domain: IAutoMovieFluidDomain,
    step: number,
  ): IAutoMovieFluidState {
    const ticks: number = Math.floor(step);
    if (ticks < 0 || ticks !== step)
      throw new Error(
        `fluid domain "${domain.id}" cannot be seeked to step ${step}: an absolute step must be a non-negative integer`,
      );
    if (ticks > domain.solver.maxSteps)
      throw new Error(
        `fluid domain "${domain.id}" cannot be seeked to step ${step}: the declared budget stops at ${domain.solver.maxSteps}`,
      );

    const columns: number = domain.grid.columns;
    const rows: number = domain.grid.rows;
    const cells: number = columns * rows;
    const dx: number = domain.grid.cellX;
    const dz: number = domain.grid.cellZ;
    const area: number = dx * dz;
    const dt: number = domain.solver.fixedStepDuration;
    const gravity: number = domain.solver.gravity;
    const dry: number = domain.solver.dryDepth;
    const damping: number = 1 + dt * domain.solver.drag;

    const depth: Float64Array = Float64Array.from(domain.depth);
    const velocityX: Float64Array = new Float64Array((columns + 1) * rows);
    const velocityZ: Float64Array = new Float64Array(columns * (rows + 1));
    const fluxX: Float64Array = new Float64Array(velocityX.length);
    const fluxZ: Float64Array = new Float64Array(velocityZ.length);
    const donorX: Int32Array = new Int32Array(velocityX.length);
    const donorZ: Int32Array = new Int32Array(velocityZ.length);
    const sourceCell: Float64Array = new Float64Array(cells);
    const drainCell: Float64Array = new Float64Array(cells);
    const scale: Float64Array = new Float64Array(cells);

    let sourceVolume: number = 0;
    let drainVolume: number = 0;
    let outflowVolume: number = 0;

    for (let index: number = 0; index < ticks; ++index) {
      const time: number = index * dt;

      // ---- momentum and upwind flux on the x faces --------------------------
      for (let row: number = 0; row < rows; ++row)
        for (let column: number = 0; column <= columns; ++column) {
          const face: number = row * (columns + 1) + column;
          const left: number = column > 0 ? row * columns + column - 1 : -1;
          const right: number = column < columns ? row * columns + column : -1;
          const speed: number = faceSpeed({
            previous: velocityX[face],
            // An `open` edge is a permanently dry ghost cell at the interior
            // cell's own bed: water spills off the rim, nothing seeps back.
            blocked:
              (left < 0 && domain.boundaries.xMin === "wall") ||
              (right < 0 && domain.boundaries.xMax === "wall") ||
              (left >= 0 && domain.solid[left] === true) ||
              (right >= 0 && domain.solid[right] === true),
            bedBefore: left >= 0 ? domain.bed[left] : domain.bed[right],
            bedAfter: right >= 0 ? domain.bed[right] : domain.bed[left],
            depthBefore: left >= 0 ? depth[left] : 0,
            depthAfter: right >= 0 ? depth[right] : 0,
            dry,
            gravity,
            dt,
            span: dx,
            damping,
          });
          if (Math.abs(speed) === Infinity)
            throw overflowedState(domain.id, index + 1);
          velocityX[face] = speed;
          const donor: number = speed > 0 ? left : speed < 0 ? right : -1;
          donorX[face] = donor;
          fluxX[face] = donor >= 0 ? speed * depth[donor] * dz * dt : 0;
        }

      // ---- momentum and upwind flux on the z faces --------------------------
      for (let row: number = 0; row <= rows; ++row)
        for (let column: number = 0; column < columns; ++column) {
          const face: number = row * columns + column;
          const back: number = row > 0 ? (row - 1) * columns + column : -1;
          const front: number = row < rows ? row * columns + column : -1;
          const speed: number = faceSpeed({
            previous: velocityZ[face],
            blocked:
              (back < 0 && domain.boundaries.zMin === "wall") ||
              (front < 0 && domain.boundaries.zMax === "wall") ||
              (back >= 0 && domain.solid[back] === true) ||
              (front >= 0 && domain.solid[front] === true),
            bedBefore: back >= 0 ? domain.bed[back] : domain.bed[front],
            bedAfter: front >= 0 ? domain.bed[front] : domain.bed[back],
            depthBefore: back >= 0 ? depth[back] : 0,
            depthAfter: front >= 0 ? depth[front] : 0,
            dry,
            gravity,
            dt,
            span: dz,
            damping,
          });
          if (Math.abs(speed) === Infinity)
            throw overflowedState(domain.id, index + 1);
          velocityZ[face] = speed;
          const donor: number = speed > 0 ? back : speed < 0 ? front : -1;
          donorZ[face] = donor;
          fluxZ[face] = donor >= 0 ? speed * depth[donor] * dx * dt : 0;
        }

      // ---- declared sources and drains for this step ------------------------
      sourceCell.fill(0);
      drainCell.fill(0);
      for (const source of domain.sources) {
        if (active(source.start, source.end, time) === false) continue;
        sourceCell[source.row * columns + source.column] += source.flowRate * dt;
      }
      for (const drain of domain.drains) {
        if (active(drain.start, drain.end, time) === false) continue;
        const cell: number = drain.row * columns + drain.column;
        if (domain.bed[cell] + depth[cell] <= drain.sillLevel) continue;
        drainCell[cell] += drain.flowRate * dt;
      }

      // ---- positivity limiter ----------------------------------------------
      for (let row: number = 0; row < rows; ++row)
        for (let column: number = 0; column < columns; ++column) {
          const cell: number = row * columns + column;
          const westFace: number = row * (columns + 1) + column;
          const southFace: number = row * columns + column;
          let outgoing: number = drainCell[cell];
          if (fluxX[westFace] < 0) outgoing -= fluxX[westFace];
          if (fluxX[westFace + 1] > 0) outgoing += fluxX[westFace + 1];
          if (fluxZ[southFace] < 0) outgoing -= fluxZ[southFace];
          if (fluxZ[southFace + columns] > 0)
            outgoing += fluxZ[southFace + columns];
          const held: number = depth[cell] * area;
          scale[cell] = outgoing > held ? held / outgoing : 1;
        }
      for (let face: number = 0; face < fluxX.length; ++face)
        if (donorX[face] >= 0) fluxX[face] *= scale[donorX[face]];
      for (let face: number = 0; face < fluxZ.length; ++face)
        if (donorZ[face] >= 0) fluxZ[face] *= scale[donorZ[face]];

      // ---- the volume ledger ------------------------------------------------
      for (let cell: number = 0; cell < cells; ++cell) {
        drainCell[cell] *= scale[cell];
        drainVolume += drainCell[cell];
        sourceVolume += sourceCell[cell];
      }
      for (let row: number = 0; row < rows; ++row) {
        // A boundary face's donor is the ghost whenever the flow points inward,
        // and a ghost is dry, so a boundary flux is either zero or outward.
        outflowVolume -= fluxX[row * (columns + 1)];
        outflowVolume += fluxX[row * (columns + 1) + columns];
      }
      for (let column: number = 0; column < columns; ++column) {
        outflowVolume -= fluxZ[column];
        outflowVolume += fluxZ[rows * columns + column];
      }

      // ---- continuity --------------------------------------------------------
      for (let row: number = 0; row < rows; ++row)
        for (let column: number = 0; column < columns; ++column) {
          const cell: number = row * columns + column;
          const westFace: number = row * (columns + 1) + column;
          const southFace: number = row * columns + column;
          // Pair opposing fluxes per axis before combining them. This preserves
          // the same grouping under a mirrored face pair; it is not a guarantee
          // that arbitrary rounded inputs or the whole solve remain symmetric.
          const netX: number = fluxX[westFace] - fluxX[westFace + 1];
          const netZ: number = fluxZ[southFace] - fluxZ[southFace + columns];
          const net: number = netX + netZ + (sourceCell[cell] - drainCell[cell]);
          const updated: number = (depth[cell] * area + net) / area;
          if (Math.abs(updated) === Infinity)
            throw overflowedState(domain.id, index + 1);
          depth[cell] = updated > 0 ? updated : 0;
        }
    }

    let volume: number = 0;
    for (let cell: number = 0; cell < cells; ++cell) volume += depth[cell] * area;
    return {
      domain: domain.id,
      step: ticks,
      time: ticks * dt,
      depth: Array.from(depth),
      velocityX: Array.from(velocityX),
      velocityZ: Array.from(velocityZ),
      volume,
      sourceVolume,
      drainVolume,
      outflowVolume,
    };
  }

  /**
   * Validate a fluid domain's lattice, budgets, stability, and declared flows.
   *
   * Checks integer positive grid counts, positive and nonnegative authored
   * scalars, count budgets, per-cell array lengths and depths, nonsolid
   * source/drain/spray sites, activity windows and sibling identities. Initial
   * depths must lie in [0, referenceDepth], and solid cells must start dry.
   * Violations retain field paths and authored values; inputs are not
   * modified.
   *
   * The Courant comparison runs only when its five authored inputs are
   * positive. A computed value above one, including Infinity, is refused at
   * `solver.fixedStepSeconds`. Admission does not bound area, damping, clock,
   * flow accumulation or spray-index products, and later water depth may exceed
   * referenceDepth. It does not certify every derived solver/surface/spray
   * result.
   */

  export function validateFluidDomain(
    props: IAutoMovieValidateFluidDomain.IProps,
  ): IAutoMovieValidation {
    const domain: IAutoMovieFluidDomain = props.domain;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    const columns: number = domain.grid.columns;
    const rows: number = domain.grid.rows;
    integer(out, `${root}.grid.columns`, "grid columns", columns, 1, Infinity);
    integer(out, `${root}.grid.rows`, "grid rows", rows, 1, Infinity);
    positive(out, `${root}.grid.cellX`, "cell size x", domain.grid.cellX);
    positive(out, `${root}.grid.cellZ`, "cell size z", domain.grid.cellZ);
    const cells: number = columns * rows;
    // A plain comparison rather than a safe-integer test: a 2³⁰ × 2³⁰ lattice
    // counts 2⁶⁰ cells, past `Number.MAX_SAFE_INTEGER`, and a guard that skipped
    // exactly the grids too large to count would let the only ones nobody can
    // afford past the one budget written to refuse them.
    if (cells > AutoMovieEngineFluidMaxCells)
      out.push(
        "range",
        `${root}.grid`,
        `fluid lattice must hold at most ${AutoMovieEngineFluidMaxCells} cells, but declared ${cells}`,
        cells,
        cells - AutoMovieEngineFluidMaxCells,
      );

    const solver: IAutoMovieFluidDomain["solver"] = domain.solver;
    positive(
      out,
      `${root}.solver.fixedStepSeconds`,
      "fixed step",
      solver.fixedStepDuration,
    );
    positive(out, `${root}.solver.gravity`, "gravity", solver.gravity);
    AutoMovieEngineValidation.validateRange(
      solver.drag,
      `${root}.solver.drag`,
      0,
      Infinity,
      "drag",
      out.items,
    );
    AutoMovieEngineValidation.validateRange(
      solver.dryDepth,
      `${root}.solver.dryDepth`,
      0,
      Infinity,
      "dry depth",
      out.items,
    );
    positive(
      out,
      `${root}.solver.referenceDepth`,
      "reference depth",
      solver.referenceDepth,
    );
    integer(
      out,
      `${root}.solver.maxSteps`,
      "max steps",
      solver.maxSteps,
      1,
      AutoMovieEngineFluidMaxSteps,
    );

    // The preceding scalar checks own the findings for nonpositive operands.
    const courant: number | null = [
      solver.fixedStepDuration,
      solver.gravity,
      solver.referenceDepth,
      domain.grid.cellX,
      domain.grid.cellZ,
    ].every((value: number): boolean => value > 0)
      ? fluidCourantNumber(domain)
      : null;
    if (courant !== null && courant > 1)
      out.push(
        "range",
        `${root}.solver.fixedStepSeconds`,
        `the explicit shallow-water step is stable only while dt·sqrt(g·referenceDepth)·sqrt(1/dx² + 1/dz²) <= 1, but the Courant number is ${courant}`,
        solver.fixedStepDuration,
        courant - 1,
      );

    length(out, `${root}.bed`, "bed", domain.bed.length, cells);
    length(out, `${root}.depth`, "depth", domain.depth.length, cells);
    length(out, `${root}.solid`, "solid", domain.solid.length, cells);
    // A broken design depth is named at its own field, not again at every cell.
    const deepest: number =
      solver.referenceDepth > 0 ? solver.referenceDepth : Infinity;
    domain.depth.forEach((value: number, index: number): void => {
      AutoMovieEngineValidation.validateRange(
        value,
        `${root}.depth[${index}]`,
        0,
        deepest,
        "water depth",
        out.items,
      );
      if (domain.solid[index] === true && value !== 0)
        out.push(
          "type",
          `${root}.depth[${index}]`,
          "a solid cell must hold no water",
          value,
        );
    });

    count(
      out,
      `${root}.sources`,
      "sources",
      domain.sources.length,
      AutoMovieEngineFluidMaxFlows,
    );
    const sourceIds: Set<string> = new Set<string>();
    domain.sources.forEach(
      (source: IAutoMovieFluidSource, index: number): void => {
        const path: string = `${root}.sources[${index}]`;
        identity(out, path, "source", source.id, sourceIds);
        site(out, path, domain, source.column, source.row);
        AutoMovieEngineValidation.validateRange(
          source.flowRate,
          `${path}.flowRate`,
          0,
          Infinity,
          "source flow rate",
          out.items,
        );
        window(out, path, source.start, source.end);
      },
    );

    count(
      out,
      `${root}.drains`,
      "drains",
      domain.drains.length,
      AutoMovieEngineFluidMaxFlows,
    );
    const drainIds: Set<string> = new Set<string>();
    domain.drains.forEach((drain: IAutoMovieFluidDrain, index: number): void => {
      const path: string = `${root}.drains[${index}]`;
      identity(out, path, "drain", drain.id, drainIds);
      site(out, path, domain, drain.column, drain.row);
      AutoMovieEngineValidation.validateRange(
        drain.flowRate,
        `${path}.flowRate`,
        0,
        Infinity,
        "drain flow rate",
        out.items,
      );
      window(out, path, drain.start, drain.end);
    });

    count(
      out,
      `${root}.sprays`,
      "spray emitters",
      domain.sprays.length,
      AutoMovieEngineFluidMaxSprays,
    );
    const sprayIds: Set<string> = new Set<string>();
    domain.sprays.forEach((spray: IAutoMovieFluidSpray, index: number): void => {
      const path: string = `${root}.sprays[${index}]`;
      identity(out, path, "spray emitter", spray.id, sprayIds);
      site(out, path, domain, spray.column, spray.row);
      positive(out, `${path}.rate`, "spray rate", spray.rate);
      positive(out, `${path}.lifetime`, "spray lifetime", spray.lifetime);
      AutoMovieEngineValidation.validateRange(
        spray.speed,
        `${path}.speed`,
        0,
        Infinity,
        "spray speed",
        out.items,
      );
      AutoMovieEngineValidation.validateRange(
        spray.spread,
        `${path}.spread`,
        0,
        1,
        "spray spread",
        out.items,
      );
      positive(out, `${path}.size`, "spray particle size", spray.size);
      positive(
        out,
        `${path}.lodDistance`,
        "spray LOD distance",
        spray.lodDistance,
      );
      integer(
        out,
        `${path}.maxParticles`,
        "spray particle cap",
        spray.maxParticles,
        1,
        AutoMovieEngineFluidMaxSprayParticles,
      );

      // Match the sampler's norm helper, including its hypot fallback for failed
      // squares.
      const axis: IAutoMovieFluidSpray["direction"] = spray.direction;
      if (AutoMovieEngineVector3.length(axis) === 0)
        out.push(
          "type",
          `${path}.direction`,
          "spray direction must be a non-zero vector",
          axis,
        );
    });

    return out.toValidation();
  }

  /**
   * Validate bindings between independent fluid domains and a building's water
   * features.
   *
   * Joins a feature's environment, space, rim and domain ids without adding
   * architecture fields to fluid domains. The supplied environment must already
   * be structurally admitted; space and boundary maps resolve duplicate ids
   * last-wins without validating those environment identities here. Rim
   * membership uses the boundary's spaces list, and material checks reject
   * blank ids without resolving a material catalogue.
   *
   * Every supplied domain is validated with validateFluidDomain, cited or not,
   * and violations are re-pathed to $input.domains[i]. Duplicate domain ids are
   * refused; features resolve both domain and validation verdict from the last
   * record with that id.
   *
   * A volume-less root basin and a domain rejected by validateFluidDomain skip
   * geometry. Other bindings test cell centres at origin.y + bed against the
   * root/descendant spaces using builtSpaceContainsPoint's numerical
   * tolerances. The test does not measure the full cell footprint or water
   * height.
   *
   * Every bed point is checked in row-major order, including in convex basins:
   * arbitrary interior bed elevations need not lie in the corners' convex hull.
   * This initial bed-centre check does not certify future solved surfaces fit
   * the basin.
   */

  export function validateWaterFeatures(
    props: IAutoMovieValidateWaterFeatures.IProps,
  ): IAutoMovieValidation {
    const environment: IAutoMovieBuiltEnvironment = props.environment;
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
    const boundaries: Map<string, IAutoMovieBuiltBoundary> = new Map(
      environment.boundaries.map(
        (
          boundary: IAutoMovieBuiltBoundary,
        ): [string, IAutoMovieBuiltBoundary] => [boundary.id, boundary],
      ),
    );
    const byDomain: Map<string, IAutoMovieFluidDomain> = new Map(
      props.domains.map(
        (domain: IAutoMovieFluidDomain): [string, IAutoMovieFluidDomain] => [
          domain.id,
          domain,
        ],
      ),
    );

    const seenDomains: Set<string> = new Set<string>();
    // Whether each domain is usable on its own terms, in the same last-one-wins
    // order `byDomain` resolves an id in, so the verdict the geometry check reads
    // belongs to the record it is about to measure.
    const soundness: Map<string, boolean> = new Map<string, boolean>();
    props.domains.forEach(
      (domain: IAutoMovieFluidDomain, index: number): void => {
        if (seenDomains.has(domain.id))
          out.push(
            "type",
            `${root}.domains[${index}].id`,
            `fluid domain id "${domain.id}" is duplicated`,
            domain.id,
          );
        seenDomains.add(domain.id);
        const validation: IAutoMovieValidation = validateFluidDomain({ domain });
        soundness.set(domain.id, validation.success);
        // Re-path rather than re-word: the domain's own violation keeps its kind,
        // its measured overshoot and its severity, so a binding report reads as the
        // same finding `validateFluidDomain` would give, at the address the binding
        // knows the domain by.
        if (validation.success === false)
          for (const item of validation.violations)
            out.items.push({
              ...item,
              path: item.path.replace("$input", `${root}.domains[${index}]`),
            });
      },
    );

    const seenFeatures: Set<string> = new Set<string>();
    props.features.forEach(
      (feature: IAutoMovieWaterFeature, index: number): void => {
        const path: string = `${root}.features[${index}]`;
        if (seenFeatures.has(feature.id))
          out.push(
            "type",
            `${path}.id`,
            `water feature id "${feature.id}" is duplicated`,
            feature.id,
          );
        seenFeatures.add(feature.id);

        if (feature.environment !== environment.id)
          out.push(
            "type",
            `${path}.environment`,
            `water feature must cite its owning built environment "${environment.id}"`,
            feature.environment,
          );

        const space: IAutoMovieBuiltSpace | undefined = spaces.get(feature.space);
        if (space === undefined)
          out.push(
            "type",
            `${path}.space`,
            `basin logical space "${feature.space}" does not resolve in built environment "${environment.id}"`,
            feature.space,
          );

        const seenBoundaries: Set<string> = new Set<string>();
        feature.boundaries.forEach((id: string, at: number): void => {
          const boundary: IAutoMovieBuiltBoundary | undefined =
            boundaries.get(id);
          if (boundary === undefined) {
            out.push(
              "type",
              `${path}.boundaries[${at}]`,
              `rim boundary "${id}" does not resolve in built environment "${environment.id}"`,
              id,
            );
            return;
          }
          if (seenBoundaries.has(id))
            out.push(
              "type",
              `${path}.boundaries[${at}]`,
              `rim boundary "${id}" is duplicated`,
              id,
            );
          seenBoundaries.add(id);
          if (!boundary.spaces.includes(feature.space))
            out.push(
              "type",
              `${path}.boundaries[${at}]`,
              `rim boundary "${id}" does not bound basin space "${feature.space}"`,
              boundary.spaces,
            );
        });

        const domain: IAutoMovieFluidDomain | undefined = byDomain.get(
          feature.domain,
        );
        if (domain === undefined) {
          out.push(
            "type",
            `${path}.domain`,
            `fluid domain "${feature.domain}" was not supplied with this binding`,
            feature.domain,
          );
          return;
        }
        if (
          space === undefined ||
          AutoMovieEngineBuiltEnvironment.spaceStatesVolume(space) === false ||
          soundness.get(feature.domain) !== true
        )
          return;
        const stray: IAutoMovieVector3 | null = strayCell({
          environment,
          space: feature.space,
          domain,
        });
        if (stray !== null)
          out.push(
            "type",
            `${path}.domain`,
            `fluid lattice of "${domain.id}" reaches outside basin space "${feature.space}"`,
            stray,
          );
      },
    );

    return out.toValidation();
  }
}

/* Number.MAX_VALUE rounds to 1024 under log2, where the power would overflow. */
function binaryExponent(value: number): number {
  return Math.min(1023, Math.floor(Math.log2(value)));
}

/*
 * Append one emitter's newest stride-selected survivors, reversing the local
 * list for increasing index order when indices are representable. The nozzle
 * uses the current state's depth; age/window products and ballistic values are
 * not validated. One axis norm/nozzle is shared within the emitter, and
 * admitted maxParticles bounds appends even if unsafe integer subtraction stops
 * advancing. Scratch storage becomes collectible on return; appended particles
 * belong to the caller's output list.
 */
function emit(props: IEmitProps): void {
  const domain: IAutoMovieFluidDomain = props.domain;
  const spray: IAutoMovieFluidSpray = props.spray;
  const cell: number = spray.row * domain.grid.columns + spray.column;
  const nozzle: IAutoMovieVector3 = {
    x: domain.grid.origin.x + (spray.column + 0.5) * domain.grid.cellX,
    y: domain.grid.origin.y + domain.bed[cell]! + props.state.depth[cell]!,
    z: domain.grid.origin.z + (spray.row + 0.5) * domain.grid.cellZ,
  };
  const stride: number =
    1 + Math.floor(Math.max(0, props.cameraDistance) / spray.lodDistance);
  const newest: number = Math.floor(props.time * spray.rate);
  const oldest: number = Math.floor((props.time - spray.lifetime) * spray.rate);
  const gravity: number = domain.solver.gravity;
  const axis: IAutoMovieVector3 = spray.direction;
  const axisLength: number = AutoMovieEngineVector3.length(axis);

  // Walk the kept indices newest-first, the multiples of the stride, so the
  // hard cap keeps the freshest particles and a far camera never visits the
  // indices it thins away; then put the survivors back in spawn order.
  const collected: IAutoMovieFluidSprayParticle[] = [];
  for (
    let index: number = newest - (newest % stride);
    index >= 0 && index > oldest;
    index -= stride
  ) {
    if (collected.length === spray.maxParticles) break;
    // The rounded integer window approximates birth <= time < birth + lifetime.
    // Clamp negative computed age; there is no second lifetime or finite check.
    const age: number = Math.max(0, props.time - index / spray.rate);
    const direction: IAutoMovieVector3 = jitter(spray, axis, axisLength, index);
    collected.push({
      spray: spray.id,
      index,
      position: {
        x: nozzle.x + direction.x * spray.speed * age,
        y:
          nozzle.y +
          direction.y * spray.speed * age -
          0.5 * gravity * age * age,
        z: nozzle.z + direction.z * spray.speed * age,
      },
      size: spray.size,
      ageRatio: age / spray.lifetime,
    });
  }
  for (let at: number = collected.length - 1; at >= 0; --at)
    props.particles.push(collected[at]!);
}

/*
 * Normalize the axis using the per-emitter borrowed norm, add three
 * domain-salted seeded components, then normalize the result. Constant scalar
 * work allocates one direction with no random-stream state. A nonzero
 * axis norm and nonzero jitter norm are premises, not checks made here;
 * invalid derived norms can yield nonunit directions.
 */
function jitter(
  spray: IAutoMovieFluidSpray,
  axis: IAutoMovieVector3,
  axisLength: number,
  index: number,
): IAutoMovieVector3 {
  const x: number =
    axis.x / axisLength +
    spray.spread *
      (2 * AutoMovieEngineMath.seededValue(spray.seed, index, JITTER_X) - 1);
  const y: number =
    axis.y / axisLength +
    spray.spread *
      (2 * AutoMovieEngineMath.seededValue(spray.seed, index, JITTER_Y) - 1);
  const z: number =
    axis.z / axisLength +
    spray.spread *
      (2 * AutoMovieEngineMath.seededValue(spray.seed, index, JITTER_Z) - 1);
  const length: number = Math.sqrt(x * x + y * y + z * z);
  return { x: x / length, y: y / length, z: z / length };
}

interface IEmitProps {
  domain: IAutoMovieFluidDomain;
  state: IAutoMovieFluidState;
  spray: IAutoMovieFluidSpray;
  time: number;
  cameraDistance: number;
  particles: IAutoMovieFluidSprayParticle[];
}

/*
 * Identify the first tick whose derived velocity or depth overflowed binary64
 * and so cannot seed the next tick.
 */
function overflowedState(domain: string, step: number): Error {
  return new Error(
    `fluid domain "${domain}" overflowed binary64 at step ${step}`,
  );
}

/*
 * One face's velocity after this step's momentum update.
 *
 * `before`/`after` separate the face in increasing index order, with absent
 * cells replaced by dry ghosts. Walls/solids return zero before arithmetic; a
 * side at or below dryDepth also blocks when its bed-plus-depth elevation is at
 * least the opposite elevation. Otherwise pressure updates the previous
 * velocity before implicit damping. All work is scalar and call-local; finite
 * inputs can still produce non-finite sums or products. The owning replay
 * checks the returned velocity before it writes the face.
 */
function faceSpeed(props: IFaceSpeedProps): number {
  if (props.blocked) return 0;
  const etaBefore: number = props.bedBefore + props.depthBefore;
  const etaAfter: number = props.bedAfter + props.depthAfter;
  const wetBefore: boolean = props.depthBefore > props.dry;
  const wetAfter: boolean = props.depthAfter > props.dry;
  if (wetBefore === false && etaAfter <= etaBefore) return 0;
  if (wetAfter === false && etaBefore <= etaAfter) return 0;
  return (
    (props.previous -
      (props.dt * props.gravity * (etaAfter - etaBefore)) / props.span) /
    props.damping
  );
}

/*
 * Scalar half-open activity test at the step start; null end is unbounded.
 * Admission belongs to the caller, and the predicate neither retains nor clamps
 * its inputs.
 */
function active(start: number, end: number | null, time: number): boolean {
  return time >= start && (end === null || time < end);
}

interface IFaceSpeedProps {
  previous: number;
  blocked: boolean;
  bedBefore: number;
  bedAfter: number;
  depthBefore: number;
  depthAfter: number;
  dry: number;
  gravity: number;
  dt: number;
  span: number;
  damping: number;
}

/*
 * Append the shared open-lower-bound range finding; scalar work has the
 * diagnostic conversion costs of validateRange and mutates only the borrowed
 * collector.
 */
function positive(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  value: number,
): void {
  return AutoMovieEngineValidation.validateRange(value, path, 0, Infinity, label, out.items, false);
}

/*
 * Require a safe integer inside inclusive bounds; one constant-work predicate
 * appends at most one finding without clamping.
 */
function integer(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  value: number,
  min: number,
  max: number,
): void {
  if (
    value < min ||
    value > max ||
    Math.abs(value) > Number.MAX_SAFE_INTEGER ||
    Math.floor(value) !== value
  )
    out.push(
      "type",
      path,
      `${label} must be an integer within [${min}, ${max}]`,
      value,
    );
}

/*
 * Compare actual length with the computed cell count, appending at most one
 * finding even for an unusable count; no array is traversed or resized here.
 */
function length(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  actual: number,
  cells: number,
): void {
  if (actual !== cells)
    out.push(
      "type",
      path,
      `${label} must hold exactly one value per cell (${cells}), but held ${actual}`,
      actual,
    );
}

/*
 * Append one range finding and overshoot when an actual collection length
 * exceeds its named budget; constant scalar work leaves the collection
 * unchanged.
 */
function count(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  actual: number,
  budget: number,
): void {
  if (actual > budget)
    out.push(
      "range",
      path,
      `a fluid domain may declare at most ${budget} ${label}, but declared ${actual}`,
      actual,
      actual - budget,
    );
}

/*
 * Check blank text and sibling duplication, then add the exact id to the
 * call-owned set. Text trimming/hashing scales with id length; blank siblings
 * receive blank findings without duplicate findings.
 */
function identity(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  id: string,
  seen: Set<string>,
): void {
  if (seen.has(id))
    out.push("type", `${path}.id`, `${label} id "${id}" is duplicated`, id);
  seen.add(id);
}

/*
 * Check each safe integer coordinate before reading solidity; an in-grid solid
 * site appends a separate finding. Constant work borrows the domain and
 * collector without retaining them.
 */
function site(
  out: IAutoMovieViolationCollector,
  path: string,
  domain: IAutoMovieFluidDomain,
  column: number,
  row: number,
): void {
  integer(
    out,
    `${path}.column`,
    "cell column",
    column,
    0,
    domain.grid.columns - 1,
  );
  integer(out, `${path}.row`, "cell row", row, 0, domain.grid.rows - 1);
  if (
    inside(column, domain.grid.columns) &&
    inside(row, domain.grid.rows) &&
    domain.solid[row * domain.grid.columns + column] === true
  )
    out.push(
      "type",
      path,
      `cell (${column}, ${row}) is solid and cannot host a declared source, drain, or spray`,
      { column, row },
    );
}

/*
 * Constant-work safe-index predicate used before solidity lookup; the limit is
 * the authored count and is admitted separately. No state is retained.
 */
function inside(value: number, limit: number): boolean {
  return (
    value >= 0 &&
    value < limit &&
    value <= Number.MAX_SAFE_INTEGER &&
    Math.floor(value) === value
  );
}

/*
 * Check nonnegative endpoints and strict end-after-start ordering; null
 * end is unbounded. Scalar checks append their own findings without mutating
 * the window or repeating ordering errors.
 */
function window(
  out: IAutoMovieViolationCollector,
  path: string,
  start: number,
  end: number | null,
): void {
  AutoMovieEngineValidation.validateRange(
    start,
    `${path}.start`,
    0,
    Infinity,
    "activity start",
    out.items,
  );
  if (end === null) return;
  AutoMovieEngineValidation.validateRange(end, `${path}.end`, 0, Infinity, "activity end", out.items);
  if (end <= start)
    out.push(
      "range",
      `${path}.end`,
      `activity end must be strictly after its start (${start}), but was ${end}`,
      end,
    );
}

/*
 * The first bed point of the lattice standing outside the basin, or `null`.
 *
 * Measures origin plus every cell centre's X/Z and authored bed Y, not the
 * depth-shifted water surface or cell footprint. A point is accepted when any
 * root/descendant volume accepts it; subtree membership is built once and
 * volume predicates retain their own numerical limits.
 *
 * Walks every row-major cell once because arbitrary bed heights invalidate
 * inference from corner points. The caller supplies a domain admitted by
 * validateFluidDomain; local subtree records become collectible on return,
 * while the returned stray point belongs to the caller. Work is subtree
 * construction plus visited points times volume-predicate cost, with one point
 * at a time and no axis-index arrays.
 */
function strayCell(props: IStrayCellProps): IAutoMovieVector3 | null {
  const domain: IAutoMovieFluidDomain = props.domain;
  const included: string[] = AutoMovieEngineBuiltEnvironment.spaceSubtree(
    props.environment.spaces,
    props.space,
  );
  const basin: IAutoMovieBuiltSpace[] = props.environment.spaces.filter(
    (space: IAutoMovieBuiltSpace): boolean => included.includes(space.id),
  );
  for (let row: number = 0; row < domain.grid.rows; ++row)
    for (let column: number = 0; column < domain.grid.columns; ++column) {
      const point: IAutoMovieVector3 = {
        x: domain.grid.origin.x + (column + 0.5) * domain.grid.cellX,
        y:
          domain.grid.origin.y + domain.bed[row * domain.grid.columns + column],
        z: domain.grid.origin.z + (row + 0.5) * domain.grid.cellZ,
      };
      if (
        basin.some((space: IAutoMovieBuiltSpace): boolean =>
          AutoMovieEngineBuiltEnvironment.spaceContainsPoint(space, point),
        ) === false
      )
        return point;
    }
  return null;
}

interface IStrayCellProps {
  environment: IAutoMovieBuiltEnvironment;
  space: string;
  domain: IAutoMovieFluidDomain;
}
