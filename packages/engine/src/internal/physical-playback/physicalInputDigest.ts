import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEnginePhysicsCache } from "../../physics/AutoMovieEnginePhysicsCache";
import { physicalProfileWithoutHulls } from "../physical-geometry/physicalProfileWithoutHulls";

/**
 * Hash every admitted sampled value without retaining one film-sized JSON
 * string.
 */
export function physicalInputDigest(
  input: IAutoMoviePhysicalSimulationInput.IInput,
): string {
  const bodies: object[] = input.bodies.map(
    (body: (typeof input.bodies)[number]): object => ({
      ...body,
      profile: physicalProfileWithoutHulls(body.profile),
      maximumBindings: body.maximumBindings ?? 16,
      handoffSeconds: body.handoffDuration ?? 0.2,
      handoffLimits: body.handoffLimits ?? {
        maximumLinearError: input.contactTolerance ?? 0.0001,
        maximumJointViolation: 64 * Number.EPSILON,
      },
      targets: targetDigests(body.targets),
    }),
  );
  return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
    AutoMovieEngineCanonicalJson.canonicalize({
      protocol: AutoMovieEnginePhysicsCache.protocol,
      solver: "automovie-xpbd-2",
      input: {
        ...input,
        substeps: input.substeps ?? 16,
        contactTolerance: input.contactTolerance ?? 0.0001,
        contactFrequency: input.contactFrequency ?? 240,
        settleSeconds: input.settleDuration ?? 0.5,
        bodies,
      },
    }),
  );
}

/**
 * The targets' digests in order; a target object that comes again takes the
 * digest of its first step.
 */
function targetDigests(
  targets: readonly IAutoMoviePhysicalSimulationInput.ITarget[],
): string[] {
  const seen = new WeakMap<IAutoMoviePhysicalSimulationInput.ITarget, string>();
  return targets.map((target): string => {
    let digest = seen.get(target);
    if (digest === undefined) {
      digest = AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        AutoMovieEngineCanonicalJson.canonicalize(target),
      );
      seen.set(target, digest);
    }
    return digest;
  });
}
