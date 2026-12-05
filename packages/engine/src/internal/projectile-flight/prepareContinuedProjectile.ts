import type {
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileState,
  IAutoMovieProjectile,
  IAutoMovieProjectileFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineAir } from "../../physics/AutoMovieEngineAir";
import { prepareProjectileDragSearch } from "./prepareProjectileDragSearch";

/**
 * Prepare a segment for its centre and velocity at any second: a flight read
 * from its own time zero, a roll's constant deceleration to rest, a rest's
 * place, with its flight, its roll's direction and speed or its rest solved
 * once here.
 *
 * @param segment The segment.
 * @param through Last second on the original launch clock to retain in a
 *   bounded drag continuation, when known.
 * @returns The state at a second since the original launch, at or after
 *   `from`.
 */
export function prepareContinuedProjectile(
  segment: IAutoMovieProjectileContinue.ISegment,
  through?: number,
): (t: number) => IAutoMovieProjectileState {
  switch (segment.kind) {
    case "flight": {
      const start: number = segment.start;
      const projectile: IAutoMovieProjectile = segment.projectile;
      const horizon: number | undefined =
        through === undefined ? undefined : through - start;
      const retained: IAutoMovieProjectileFlight | undefined =
        horizon === undefined || projectile.drag === undefined
          ? undefined
          : prepareProjectileDragSearch(
              projectile,
              horizon,
            )?.finish(horizon);
      const at: (t: number) => IAutoMovieProjectileState =
        AutoMovieEngineAir.prepareProjectile(
          retained === undefined
            ? projectile
            : { ...projectile, flight: retained },
        );
      return (t: number): IAutoMovieProjectileState => at(t - start);
    }
    case "roll": {
      const speed: number = AutoMovieEngineVector3.length(segment.velocity);
      const along: IAutoMovieVector3 =
        speed > 0
          ? AutoMovieEngineVector3.scale(segment.velocity, 1 / speed)
          : segment.velocity;
      const turned: Pick<IAutoMovieProjectileState, "rotation"> =
        segment.rotation === undefined ? {} : { rotation: segment.rotation };
      return (t: number): IAutoMovieProjectileState => {
        // The seconds it has rolled.
        const rolled: number = Math.min(t, segment.end) - segment.start;
        const moving: number = Math.max(
          0,
          speed - segment.deceleration * rolled,
        );
        return {
          position: AutoMovieEngineVector3.add(
            segment.origin,
            AutoMovieEngineVector3.scale(
              along,
              speed * rolled - 0.5 * segment.deceleration * rolled * rolled,
            ),
          ),
          velocity: AutoMovieEngineVector3.scale(along, moving),
          ...turned,
        };
      };
    }
    case "rest": {
      const turned: Pick<IAutoMovieProjectileState, "rotation"> =
        segment.rotation === undefined ? {} : { rotation: segment.rotation };
      return (): IAutoMovieProjectileState => ({
        position: segment.position,
        velocity: { x: 0, y: 0, z: 0 },
        ...turned,
      });
    }
  }
}
