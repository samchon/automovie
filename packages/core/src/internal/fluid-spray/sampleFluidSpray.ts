import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidState,
  IAutoMovieSampleFluidSpray,
} from "@automovie/interface";

import { assertFluidSprayDomain } from "./assertFluidSprayDomain";
import { emitFluidSpray } from "./emitFluidSpray";
import { prepareFluidSprayEmitter } from "./prepareFluidSprayEmitter";

/**
 * Sample every spray emitter of a domain, in declaration order, at one solved
 * state of that domain; an omitted camera distance is zero.
 */
export function sampleFluidSpray(
  props: IAutoMovieSampleFluidSpray.IProps,
): IAutoMovieFluidSpraySample {
  const domain: IAutoMovieFluidDomain = props.domain;
  const state: IAutoMovieFluidState = props.state;
  assertFluidSprayDomain(domain.id, state.domain);
  const cameraDistance: number = props.cameraDistance ?? 0;
  const time: number = state.time;
  const particles: IAutoMovieFluidSprayParticle[] = [];
  for (const spray of domain.sprays)
    emitFluidSpray(
      prepareFluidSprayEmitter(domain, spray),
      state,
      time,
      cameraDistance,
      particles,
    );
  return { step: state.step, time, particles };
}
