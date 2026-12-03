import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Domain salts separate the three seeded components of each launch. */
const JITTER_X: number = 0x73707278;
const JITTER_Y: number = 0x73707279;
const JITTER_Z: number = 0x7370727a;

/** Fixed nozzle and launch inputs shared by reads of one emitter. */
interface IPreparedFluidSprayEmitter {
  readonly spray: IAutoMovieFluidSpray;
  readonly cell: number;
  readonly x: number;
  readonly bedY: number;
  readonly z: number;
  readonly axis: IAutoMovieVector3;
  readonly halfGravity: number;
}

/** Bind the world-space bed position and normalized launch axis of one emitter. */
export function prepareFluidSprayEmitter(
  domain: IAutoMovieFluidDomain,
  spray: IAutoMovieFluidSpray,
): IPreparedFluidSprayEmitter {
  const { columns, cellX, cellZ, origin }: IAutoMovieFluidDomain["grid"] =
    domain.grid;
  const { column, row, direction }: IAutoMovieFluidSpray = spray;
  const cell: number = row * columns + column;
  const length: number = AutoMovieEngineVector3.length(direction);
  return {
    spray,
    cell,
    x: origin.x + (column + 0.5) * cellX,
    bedY: origin.y + domain.bed[cell]!,
    z: origin.z + (row + 0.5) * cellZ,
    axis: {
      x: direction.x / length,
      y: direction.y / length,
      z: direction.z / length,
    },
    halfGravity: 0.5 * domain.solver.gravity,
  };
}

/** Append one emitter's newest stride-selected survivors in spawn order. */
export function emitFluidSpray(
  emitter: IPreparedFluidSprayEmitter,
  state: IAutoMovieFluidState,
  time: number,
  cameraDistance: number,
  particles: IAutoMovieFluidSprayParticle[],
): void {
  const {
    id,
    lodDistance,
    rate,
    lifetime,
    maxParticles,
    seed,
    spread,
    speed,
    size,
  }: IAutoMovieFluidSpray = emitter.spray;
  const nozzleY: number = emitter.bedY + state.depth[emitter.cell]!;
  const stride: number =
    1 + Math.floor(Math.max(0, cameraDistance) / lodDistance);
  const newest: number = Math.floor(time * rate);
  const oldest: number = Math.floor((time - lifetime) * rate);

  // Walk kept indices newest-first so the cap keeps the freshest particles.
  // An admitted cap bounds work even if unsafe subtraction stops advancing.
  const collected: IAutoMovieFluidSprayParticle[] = [];
  for (
    let index: number = newest - (newest % stride);
    index >= 0 && index > oldest;
    index -= stride
  ) {
    if (collected.length === maxParticles) break;
    // The rounded integer window approximates birth <= time < birth + lifetime.
    const age: number = Math.max(0, time - index / rate);
    const direction: IAutoMovieVector3 = jitter(
      emitter.axis,
      seed,
      spread,
      index,
    );
    collected.push({
      spray: id,
      index,
      position: {
        x: emitter.x + direction.x * speed * age,
        y:
          nozzleY +
          direction.y * speed * age -
          emitter.halfGravity * age * age,
        z: emitter.z + direction.z * speed * age,
      },
      size,
      ageRatio: age / lifetime,
    });
  }
  for (let at: number = collected.length - 1; at >= 0; --at)
    particles.push(collected[at]!);
}

/** Add seeded jitter to the prepared axis, then normalize the launch direction. */
function jitter(
  axis: IAutoMovieVector3,
  seed: number,
  spread: number,
  index: number,
): IAutoMovieVector3 {
  const x: number =
    axis.x +
    spread * (2 * AutoMovieEngineMath.seededValue(seed, index, JITTER_X) - 1);
  const y: number =
    axis.y +
    spread * (2 * AutoMovieEngineMath.seededValue(seed, index, JITTER_Y) - 1);
  const z: number =
    axis.z +
    spread * (2 * AutoMovieEngineMath.seededValue(seed, index, JITTER_Z) - 1);
  const length: number = Math.sqrt(x * x + y * y + z * z);
  return { x: x / length, y: y / length, z: z / length };
}
