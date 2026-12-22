import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieJointPose, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { aerialMassHistory } from "../human-aerial/aerialMassHistory";
import { prepareAerialTurn } from "../human-aerial/prepareAerialTurn";
import type { IStanceKey } from "../human-stance/IStanceKey";
import type { prepareStanceJoints } from "../human-stance/prepareStanceJoints";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { prepareArc } from "../projectile-flight/prepareArc";
import type { ISupportInput } from "./ISupportInput";

interface IEndpoint extends IStanceKey {
  readonly rotation: Frame["rotation"];
}

/** Fit the gravity chord to the mass centres at release and landing. */
export function prepareInversionFlight(
  input: ISupportInput, model: ReturnType<typeof prepareStanceJoints>, from: IEndpoint, to: IEndpoint,
) {
  const start = from.second, end = to.second, duration = end - start;
  const times = [start, end];
  const rest = Sampling.prepareMinimumJerk();
  function read(time: number) {
    const u = rest.share((time - start) / duration);
    return { joints: model.unpack(from.x.map((value, i) => value + (to.x[i]! - value) * u)) };
  }
  const initialJoints = model.unpack(from.x), finalJoints = model.unpack(to.x);
  function jointRates(time: number): IAutoMovieJointPose[] {
    const rate = rest.rate((time - start) / duration) / duration;
    return initialJoints.map((joint, i) => ({
      bone: joint.bone,
      flexion: ((finalJoints[i]!.flexion ?? 0) - (joint.flexion ?? 0)) * rate,
      abduction: ((finalJoints[i]!.abduction ?? 0) - (joint.abduction ?? 0)) * rate,
      twist: ((finalJoints[i]!.twist ?? 0) - (joint.twist ?? 0)) * rate,
    }));
  }
  const history = aerialMassHistory(input.rig, input.joints, { read, jointRates }, end);
  const release = history?.(start), landing = history?.(end);
  if (!history || !release || !landing) return undefined;
  const gravity = { x: 0, y: -Gravity.STANDARD, z: 0 };
  const velocity = V.addScaled(V.scale(V.subtract(to.position, from.position), 1 / duration), gravity, -duration / 2);
  const arc = prepareArc({ origin: from.position, velocity, gravity, scope: { start, end } });
  const initial = Q.rotateVector(from.rotation, release.centre);
  const final = Q.rotateVector(to.rotation, landing.centre);
  const takeoff = velocity.y + (final.y - initial.y) / duration;
  if (!arc || !(takeoff > 0 && takeoff < Gravity.STANDARD * duration)) return undefined;
  const turn = prepareAerialTurn(history, { arrival: to.rotation }, from.rotation, times);
  if (!turn) return undefined;
  function at(second: number): ITravelPose {
    const sample = arc!.at(second);
    const state = turn!.at(second);
    return {
      root: { position: V.add(sample.position, state.offset), rotation: state.rotation },
      velocity: V.add(sample.velocity, state.velocity), angularVelocity: state.angularVelocity,
      joints: read(second).joints, limbs: {},
    };
  }
  return { at, apex: start + takeoff / Gravity.STANDARD };
}
