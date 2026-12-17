import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import { softBodyParticleCount } from "../soft-body-lattice/softBodyParticleCount";
import {
  validateSoftBodyStep,
} from "../soft-body-validation/validateSoftBodyStep";
import type { IStepHistory } from "../step-history/IStepHistory";
import type { IStepStore } from "../step-history/IStepStore";
import { prepareStepStore } from "../step-history/prepareStepStore";
import type { ISoftBodyCheckpoint } from "./ISoftBodyCheckpoint";
import type { ISoftBodyIntegrator } from "./ISoftBodyIntegrator";
import { SOFT_BODY_PARTICLE_BYTES } from "./SOFT_BODY_PARTICLE_BYTES";
import { prepareSoftBodyIntegrator } from "./prepareSoftBodyIntegrator";

/**
 * Prepare the integration of an admitted cloth domain from its authored rest
 * boundary, read at one absolute fixed step. Without declared compliance and
 * contact the solve is the plain position-based one, operation for operation.
 * With compliance, each sweep projects prepared edges as compliant
 * constraints with their own multipliers
 * (`prepareSolveSoftBodyCompliantSweep`); with contact, a collider's push is
 * followed by Coulomb friction (`prepareApplySoftBodyFriction`). A body with
 * aerodynamics or pressure receives the corresponding impulses before
 * position prediction.
 * A released moving anchor regains its mass and leaves at its last target
 * velocity. Each position and rate must be representable at the step
 * boundary. An observer reads completed steps and the held particles' loads
 * from the compliant distance constraints.
 *
 * Indexed topology is bound once. Its interior hinges and unique edge
 * constraints share the fixed-step integration and contact projections.
 * A domain's tethers, a sheet's dihedral bends and a skin join each sweep in
 * a fixed order: dihedral bends, the distance sweep, tethers, self-contact,
 * then the skin, so a back stop holds at the end of every sweep. A skin needs
 * `boundaries`.
 *
 * A later step continues the last read and an earlier one replays from the
 * nearest state `history` keeps. Every sample object is an input of its step:
 * a read whose sample at some step is another object than the one that step was
 * solved from solves again from that step, so do not change a sample in place.
 * An observed read integrates every step from zero, because the observer reads
 * them all.
 */
export function prepareSimulateSoftBodyCore(
  domain: ISoftBodyDomainOrCloth,
  state: string | null,
  history: IStepHistory = {},
): (
  step: number,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[] | null,
  observer?: IAutoMovieSoftBodyObserver | null,
) => IAutoMovieSoftBodyState {
  const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
    prepareSoftBodyIntegrator(domain, state, undefined);
  // The sample each step was last solved from.
  const solved: (IAutoMovieSoftBodyBoundarySample | null)[] = [];
  let run: ISoftBodyIntegrator | undefined;
  // A failed projection can leave the in-place working arrays half updated.
  let whole: boolean = false;
  function reset(): void {
    whole = false;
    run = begin(solved[0]!);
    whole = true;
  }
  const store: IStepStore = prepareStepStore<ISoftBodyCheckpoint>(
    `soft body "${domain.id}"`,
    domain.solver.maxSteps,
    softBodyParticleCount(domain) * SOFT_BODY_PARTICLE_BYTES,
    history,
    {
      get step(): number {
        return run !== undefined && whole ? run.step : Infinity;
      },
      reset,
      save: (into: ISoftBodyCheckpoint | undefined): ISoftBodyCheckpoint =>
        run!.save(into),
      load: (kept: ISoftBodyCheckpoint, step: number): void => {
        run!.load(kept, step);
        whole = true;
      },
    },
  );

  return (
    step: number,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[] | null,
    observer: IAutoMovieSoftBodyObserver | null = null,
  ): IAutoMovieSoftBodyState => {
    validateSoftBodyStep(domain, step);
    const through: number = Math.min(step + 1, solved.length);
    let changed: number = 0;
    while (
      changed < through &&
      solved[changed] === (boundaries?.[changed] ?? null)
    )
      ++changed;
    if (changed === 0) solved[0] = boundaries?.[0] ?? null;
    if (changed < through) {
      solved.length = Math.max(1, changed);
      store.invalidate(changed);
    }

    function advance(to: number): void {
      const held: ISoftBodyIntegrator = run!;
      while (held.step < to) {
        const index: number = held.step + 1;
        const sample: IAutoMovieSoftBodyBoundarySample | null =
          boundaries?.[index] ?? null;
        whole = false;
        held.advance(sample, observer);
        whole = true;
        solved[index] = sample;
      }
    }
    if (observer === null) store.seek(step, advance);
    else {
      reset();
      while (run!.step < step) {
        store.record();
        advance(run!.step + 1);
      }
    }
    return run!.read();
  };
}
