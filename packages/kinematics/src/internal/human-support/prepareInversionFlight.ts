import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { aerialMassHistory } from "../human-aerial/aerialMassHistory";
import { prepareAerialTurn } from "../human-aerial/prepareAerialTurn";
import type { IStanceKey } from "../human-stance/IStanceKey";
import type { prepareStanceJoints } from "../human-stance/prepareStanceJoints";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { prepareArc } from "../projectile-flight/prepareArc";
import type { ISupportInput } from "./ISupportInput";

/** Fit the gravity chord to the mass centres at release and landing. */
export function prepareInversionFlight(
  input: ISupportInput, model: ReturnType<typeof prepareStanceJoints>, from: IEndpoint, to: IEndpoint,
) {
  const start = from.second, end = to.second, duration = end - start;
  const times = [start, end];
  const rest = Sampling.prepareMinimumJerk();
  function read(time: number) {
    const u = rest.share((time - start) / duration);
    return {
      joints: model.unpack(
        from.x.map((value, i) => value + (to.x[i]! - value) * u),
      ),
    };
  }
  const history = aerialMassHistory(
    input.rig,
    input.joints,
    { times, read },
    start,
    end,
  );
  const release = history?.(start), landing = history?.(end);
  if (!history || !release || !landing) return undefined;
  const gravity = { x: 0, y: -Gravity.STANDARD, z: 0 };
  const velocity = V.addScaled(
    V.scale(V.subtract(to.position, from.position), 1 / duration),
    gravity,
    -duration / 2,
  );
  const arc = prepareArc({
    origin: from.position,
    velocity,
    gravity,
    scope: { start, end },
  });
  const initial = Q.rotateVector(from.rotation, release.centre);
  const final = Q.rotateVector(to.rotation, landing.centre);
  const takeoff = velocity.y + (final.y - initial.y) / duration;
  if (!arc || !(takeoff > 0 &&
    takeoff < Gravity.STANDARD * duration))
    return undefined;
  const turn = prepareAerialTurn(
    history,
    { arrival: to.rotation },
    from.rotation,
    times,
  );
  if (!turn) return undefined;
  function at(second: number): ITravelPose {
    const sample = arc!.at(second);
    const state = turn!.at(second);
    return {
      root: {
        position: V.add(sample.position, state.offset),
        rotation: state.rotation,
      },
      velocity: V.add(sample.velocity, state.velocity),
      angularVelocity: state.angularVelocity,
      joints: read(second).joints,
      limbs: {},
    };
  }
  return { at, apex: start + takeoff / Gravity.STANDARD };
}

interface IEndpoint extends IStanceKey {
  readonly rotation: Frame["rotation"];
}
