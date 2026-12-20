import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireValue } from "./requireValue";

/*
 * A striking limb as the capture audits it: which hand or foot carries the
 * strike, its root bone, its bare anatomical length from the compiler's body
 * measure, and point-to-tapered-capsule surface arithmetic.
 */
export namespace StrikingLimb {
  export type End = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  export interface ICapsule {
    name: string;
    a: IAutoMovieVector3;
    b: IAutoMovieVector3;
    radius: number;
    tail: number;
  }

  export interface IGap {
    distance: number;
    bone: AutoMovieHumanoidBone | undefined;
    part: string;
  }

  /** Read the striking end joint from retained frames between entry and peak. */
  export function end(
    reader: IAutoMoviePerformanceReader,
    subject: string,
    action: Pick<IAutoMoviePerformanceReader.IAction, "action" | "entry">,
    until: number,
  ): End {
    const punch: boolean = action.action === "punch";
    const candidates: readonly End[] = punch
      ? ["leftHand", "rightHand"]
      : ["leftFoot", "rightFoot"];
    function readFrame(filmSecond: number, bone: string): IAutoMoviePerformanceReader.IFrame {
      const sample = requireValue(reader.read({ filmSecond }));
      const found = sample.performers.find((row) => row.id === subject)?.frames.find(
        (f) => f.type === "joint" && f.path.length === 1 && f.path[0] === bone,
      );
      if (found === undefined)
        throw new Error(`Missing joint frame ${bone} for ${subject} at ${filmSecond} s.`);
      return found;
    }
    function seen(filmSecond: number, bone: End): IAutoMovieVector3 {
      const world = readFrame(filmSecond, bone).world.translation;
      if (!punch) return world;
      const sample = requireValue(reader.read({ filmSecond }));
      const frames = sample.performers.find((row) => row.id === subject)?.frames ?? [];
      const chest = frames.find((f) => f.type === "joint" && f.path[0] === "upperChest")
        ?? frames.find((f) => f.type === "joint" && f.path[0] === "chest");
      if (chest === undefined)
        throw new Error(`Missing chest frame for ${subject} at ${filmSecond} s.`);
      return AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(chest.world.rotation),
        AutoMovieGeometryVector3.subtract(world, chest.world.translation),
      );
    }
    let best: End = candidates[0]!;
    let far: number = -1;
    for (const bone of candidates) {
      const moved = AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(seen(until, bone), seen(action.entry, bone)),
      );
      if (moved > far) {
        far = moved;
        best = bone;
      }
    }
    return best;
  }

  export function side(limb: End): AutoMovieHumanSide {
    return limb === "leftHand" || limb === "leftFoot" ? "left" : "right";
  }

  export function leg(limb: End): boolean {
    return limb === "leftFoot" || limb === "rightFoot";
  }

  export function root(limb: End): AutoMovieHumanoidBone {
    const bones: ISideBones = BONES[side(limb)];
    return leg(limb) ? bones.upperLeg : bones.upperArm;
  }

  /** Bare anatomical limb length from its root joint in metres. */
  export function length(body: ILengthBody, limb: End, knee: boolean): number {
    const m = body.measure;
    if (knee) return m.thigh + m.thighRadius;
    return leg(limb)
      ? m.thigh + m.shank + m.footLength
      : m.upperArm + m.forearm + m.hand;
  }

  /** Signed distance from a point to a tapered capsule's surface in metres. */
  export function surface(point: IAutoMovieVector3, capsule: ICapsule): number {
    const axis = AutoMovieGeometryVector3.subtract(capsule.b, capsule.a);
    const span = AutoMovieGeometryVector3.length(axis);
    function at(u: number): number {
      return (
        AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(
            point,
            span > 1e-12
              ? AutoMovieGeometryVector3.add(capsule.a, AutoMovieGeometryVector3.scale(axis, u / span))
              : capsule.a,
          ),
        ) -
        (capsule.radius + (span > 1e-12 ? ((capsule.tail - capsule.radius) * u) / span : 0))
      );
    }
    if (span <= 1e-12) return at(0);
    const k = (capsule.tail - capsule.radius) / span;
    if (Math.abs(k) >= 1) return Math.min(at(0), at(span));
    const from = AutoMovieGeometryVector3.subtract(point, capsule.a);
    const s = AutoMovieGeometryVector3.dot(from, axis) / span;
    const h = Math.sqrt(Math.max(0, AutoMovieGeometryVector3.dot(from, from) - s * s));
    return at(Math.min(span, Math.max(0, s + (k * h) / Math.sqrt(1 - k * k))));
  }

  export interface ILengthBody {
    measure: Pick<
      IAutoMovieBodyMeasure,
      | "upperArm"
      | "forearm"
      | "hand"
      | "thigh"
      | "shank"
      | "footLength"
      | "thighRadius"
    >;
  }
}

interface ISideBones {
  upperLeg: AutoMovieHumanoidBone;
  lowerLeg: AutoMovieHumanoidBone;
  foot: AutoMovieHumanoidBone;
  upperArm: AutoMovieHumanoidBone;
  lowerArm: AutoMovieHumanoidBone;
  hand: AutoMovieHumanoidBone;
}

const BONES: Readonly<Record<AutoMovieHumanSide, ISideBones>> = {
  left: {
    upperLeg: "leftUpperLeg",
    lowerLeg: "leftLowerLeg",
    foot: "leftFoot",
    upperArm: "leftUpperArm",
    lowerArm: "leftLowerArm",
    hand: "leftHand",
  },
  right: {
    upperLeg: "rightUpperLeg",
    lowerLeg: "rightLowerLeg",
    foot: "rightFoot",
    upperArm: "rightUpperArm",
    lowerArm: "rightLowerArm",
    hand: "rightHand",
  },
};
