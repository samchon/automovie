import type {
  IAutoMovieCollisionResponse,
  IAutoMovieImpact,
  IAutoMoviePose,
  IAutoMovieRecoilPush,
  IAutoMovieSuggestCollisionResponse,
} from "@automovie/interface";

import { impulseToRecoilPush } from "./impulseToRecoilPush";
import { prepareImpactRecoil } from "./prepareImpactRecoil";
import { resolveImpact } from "./resolveImpact";

export function suggestCollisionResponse(
  props: IAutoMovieSuggestCollisionResponse.IProps,
): IAutoMovieCollisionResponse {
  /*
   * Suggest how a collision resolves: run resolveImpact for the impulse,
   * bridge it to a recoil push, and (when a struck `chain` + `skeleton` are
   * given) bound that push by joint ROM into a flinch pose via
   * impactRecoil. This is the reusable core the pipeline (and
   * detectBodyCollision) attaches to a contact warning; it wires together
   * resolveImpact and impactRecoil, whose consumer was previously missing.
   */
  const impact: IAutoMovieImpact = resolveImpact(
    props.a,
    props.b,
    props.normal,
  );
  const push: IAutoMovieRecoilPush = impulseToRecoilPush(
    impact.impulse,
    props.gainDegPerImpulse,
  );
  const recoil: IAutoMoviePose | null =
    props.chain !== undefined && props.skeleton !== undefined
      ? prepareImpactRecoil(
          props.chain,
          props.skeleton,
          props.falloff,
        )(push)
      : null;
  return { impact, push, recoil };
}
