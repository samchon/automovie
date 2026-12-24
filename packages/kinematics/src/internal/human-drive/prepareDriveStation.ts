import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieModelProducts as Model,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { DriveStation } from "./DriveStation";
import type { IDriveModel } from "./IDriveModel";
import type { IDriveTrack } from "./IDriveTrack";
import { prepareDriveRates } from "./prepareDriveRates";

// Pinocchio b4a22836a550 include/pinocchio/src/algorithm/frames.hxx:72-98
// and unittest/frames.cpp:153-180. A world-aligned site sees each ancestor's
// translation and angular velocity crossed with its current lever arm.
export function prepareDriveStation(
  model: IDriveModel,
  tracks: ReadonlyMap<string, IDriveTrack>,
  placement: Frame,
): (site: string) => DriveStation | undefined {
  const joints = new Map(model.joints.map((joint) => [joint.id, joint]));
  const sites = new Map(model.affordances.map((site) => [site.id, site]));
  const rates = prepareDriveRates(model, tracks);
  const zero: Vector = { x: 0, y: 0, z: 0 };
  return function station(name: string): DriveStation | undefined {
    const site = sites.get(name);
    if (!site) return undefined;
    const axes: Model.IAxis[] = [];
    const names: string[] = [name];
    for (
      let id: string | null | undefined = site.rides;
      typeof id === "string";
    ) {
      const joint: Model.IJoint | undefined = joints.get(id);
      if (!joint) return undefined;
      if (rates.has(id)) {
        // The articulation's own affordance rides its parent. Its frame
        // therefore gives the joint pivot before this coordinate is applied.
        if (joint.axes.length !== 1 || !sites.has(id)) return undefined;
        names.push(id);
        axes.push(joint.axes[0]!);
      }
      id = joint.parent;
    }
    return ({ filmSecond, side }) => {
      const samples = new Map(
        Array.from(
          tracks,
          ([id, track]) => [id, track.sample(filmSecond)] as const,
        ),
      );
      const state = Object.fromEntries(
        Array.from(samples, ([id, sample]) => [id, [sample.value]] as const),
      );
      const posed = model.frames(names, state, placement);
      if (!posed) return undefined;
      const root: Frame = posed.frames[0]!;
      let velocity: Vector = zero;
      let angularVelocity: Vector = zero;
      let otherVelocity: Vector = zero;
      let otherSpin: Vector = zero;
      for (const [i, axis] of axes.entries()) {
        const pivot: Frame = posed.frames[i + 1]!;
        const direction: Vector = Q.rotateVector(
          pivot.rotation,
          axis.direction,
        );
        const rate = rates.get(names[i + 1]!)!;
        const a: number = rate(posed.state, samples, side ?? "right");
        const b: number = side ? a : rate(posed.state, samples, "left");
        const turn: boolean = axis.unit === "deg";
        const spin: Vector = turn ? V.scale(direction, Q.DEG2RAD) : zero;
        const travel: Vector = turn
          ? V.cross(spin, V.subtract(root.position, pivot.position))
          : direction;
        velocity = V.addScaled(velocity, travel, a);
        angularVelocity = V.addScaled(angularVelocity, spin, a);
        if (!side) {
          otherVelocity = V.addScaled(otherVelocity, travel, b);
          otherSpin = V.addScaled(otherSpin, spin, b);
        }
      }
      if (
        ![velocity, angularVelocity, otherVelocity, otherSpin].every((v) => V.length(v) <= Number.MAX_VALUE)
      )
        return undefined;
      return {
        root,
        velocity: side || V.equals(velocity, otherVelocity) ? velocity : null,
        angularVelocity: side || V.equals(angularVelocity, otherSpin)
          ? angularVelocity
          : null,
      };
    };
  };
}
