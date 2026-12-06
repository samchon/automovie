import type {
  IAutoMovieFluidSpray,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedFluidSprayEmitter } from "./IPreparedFluidSprayEmitter";
import { jitterFluidSprayDirection } from "./jitterFluidSprayDirection";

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
    const direction: IAutoMovieVector3 = jitterFluidSprayDirection(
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
