import type {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import type {
  AutoMovieEngineSoftBody,
} from "../../soft/AutoMovieEngineSoftBody";
import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import type {
  ISoftBodyIntegrator,
} from "../soft-body-solver/ISoftBodyIntegrator";
import {
  prepareSoftBodyIntegrator,
} from "../soft-body-solver/prepareSoftBodyIntegrator";
import type {
  IIndexedSoftClothTopology,
} from "../soft-body-topology/IIndexedSoftClothTopology";
import {
  prepareSoftBodyBoundaryValidation,
} from "../soft-body-validation/prepareSoftBodyBoundaryValidation";
import {
  validateSoftBodyStep,
} from "../soft-body-validation/validateSoftBodyStep";

/**
 * Prepare boundary-driven integrations of one domain.
 *
 * Each run admits every sample before it advances. A step that fails part-way
 * leaves the run refusing every later call with the same reason.
 */
export function prepareSoftBodyBoundaryIntegration(
  domain: ISoftBodyDomainOrCloth,
  state: string | null,
  externalCapsules: readonly string[],
  topology?: IIndexedSoftClothTopology,
): ReturnType<typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries> {
  const authored: ReadonlySet<number> = new Set(
    domain.anchors.map(
      (anchor: IAutoMovieSoftAnchor): number => anchor.particle,
    ),
  );
  const validate: ReturnType<typeof prepareSoftBodyBoundaryValidation> =
    prepareSoftBodyBoundaryValidation(domain, authored, externalCapsules);
  const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
    prepareSoftBodyIntegrator(
      domain,
      state,
      authored,
      externalCapsules.length > 0,
      topology,
    );
  return (
    initial: IAutoMovieSoftBodyBoundarySample,
  ): AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration => {
    validate(initial, 0);
    validateSoftBodyStep(domain, 0);
    const run: ISoftBodyIntegrator = begin(initial);
    let rethrow: (() => never) | undefined;
    return {
      get step(): number {
        return run.step;
      },
      read: (): IAutoMovieSoftBodyState => {
        rethrow?.();
        return run.read();
      },
      advance: (
        boundary: IAutoMovieSoftBodyBoundarySample,
        observer: IAutoMovieSoftBodyObserver | null = null,
        keepPrevious: boolean = false,
      ): void => {
        rethrow?.();
        const next: number = run.step + 1;
        validateSoftBodyStep(domain, next);
        validate(boundary, next);
        try {
          run.advance(boundary, observer, keepPrevious);
        } catch (reason) {
          if (run.step !== next)
            rethrow = (): never => {
              throw reason;
            };
          throw reason;
        }
      },
      rewind: (): void => {
        rethrow?.();
        run.rewind();
      },
    };
  };
}
