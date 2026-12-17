import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Resolve the lower hull of a signed full turn about the root's lateral axis. */
export function prepareRollProfile(
  segments: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  forward: IAutoMovieVector3,
) {
  type Part = IAutoMovieMotionHumanContactWindow["part"];
  interface ISupport {
    part: Part;
    cosine: number;
    sine: number;
    radius: number;
  }
  interface ISpan {
    start: number;
    end: number;
    support: ISupport;
  }
  const turn: number = 2 * Math.PI;
  function part(bone: AutoMovieHumanoidBone): Part {
    switch (bone) {
      case "hips":
        return "seat";
      case "spine":
      case "chest":
      case "upperChest":
      case "leftShoulder":
      case "rightShoulder":
        return "back";
      case "neck":
      case "jaw":
      case "leftEye":
      case "rightEye":
      case "head":
        return "head";
      case "leftToes":
        return "leftFoot";
      case "rightToes":
        return "rightFoot";
      case "leftUpperLeg":
      case "rightUpperLeg":
      case "leftLowerLeg":
      case "rightLowerLeg":
      case "leftUpperArm":
      case "rightUpperArm":
      case "leftLowerArm":
      case "rightLowerArm":
      case "leftFoot":
      case "rightFoot":
        return bone;
      case "leftHand":
      case "leftThumbMetacarpal":
      case "leftThumbProximal":
      case "leftThumbDistal":
      case "leftIndexProximal":
      case "leftIndexIntermediate":
      case "leftIndexDistal":
      case "leftMiddleProximal":
      case "leftMiddleIntermediate":
      case "leftMiddleDistal":
      case "leftRingProximal":
      case "leftRingIntermediate":
      case "leftRingDistal":
      case "leftLittleProximal":
      case "leftLittleIntermediate":
      case "leftLittleDistal":
        return "leftHand";
      case "rightHand":
      case "rightThumbMetacarpal":
      case "rightThumbProximal":
      case "rightThumbDistal":
      case "rightIndexProximal":
      case "rightIndexIntermediate":
      case "rightIndexDistal":
      case "rightMiddleProximal":
      case "rightMiddleIntermediate":
      case "rightMiddleDistal":
      case "rightRingProximal":
      case "rightRingIntermediate":
      case "rightRingDistal":
      case "rightLittleProximal":
      case "rightLittleIntermediate":
      case "rightLittleDistal":
        return "rightHand";
    }
  }
  function height(s: ISupport, angle: number): number {
    return s.cosine * Math.cos(angle) + s.sine * Math.sin(angle) + s.radius;
  }
  function integral(s: ISupport, angle: number): number {
    return s.cosine * Math.sin(angle) - s.sine * Math.cos(angle) +
      s.radius * angle;
  }
  // A sphere supports at its centre projection plus its radius. A capsule
  // contributes both caps and a polytope contributes each of its vertices.
  // Insert each candidate only where it dominates the current support.
  let spans: ISpan[] = [];
  function include(next: ISupport): void {
    if (spans.length === 0) {
      spans.push({ start: 0, end: turn, support: next });
      return;
    }
    const out: ISpan[] = [];
    for (const { start, end, support } of spans) {
      const a: number = next.cosine - support.cosine;
      const b: number = next.sine - support.sine;
      const r: number = support.radius - next.radius;
      const length: number = Math.hypot(a, b);
      const cuts: number[] = [end];
      if (Math.abs(r) < length) {
        const phase: number = Math.atan2(b, a);
        const delta: number = Math.acos(r / length);
        for (const angle of [phase - delta, phase + delta]) {
          const t: number = angle < 0 ? angle + turn : angle;
          if (start < t && t < end) cuts.push(t);
        }
        cuts.sort((x: number, y: number): number => x - y);
      }
      let from: number = start;
      for (const to of cuts) {
        if (to === from) continue;
        const mid: number = (from + to) / 2;
        // In an internal tangency the midpoint can be the only equality
        // in a full turn. The enclosing surface bears throughout.
        const winner: ISupport = Math.abs(r) >= length
          ? r < 0
            ? next
            : support
          : height(next, mid) > height(support, mid)
            ? next
            : support;
        const last: ISpan | undefined = out[out.length - 1];
        if (last?.support === winner) last.end = to;
        else out.push({ start: from, end: to, support: winner });
        from = to;
      }
    }
    spans = out;
  }
  function place(
    transform: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      transform.position,
      AutoMovieCoreQuaternion.rotateVector(transform.rotation, point),
    );
  }
  for (const segment of segments)
    for (const shape of segment.shapes) {
      const owner: Part = part(segment.bone);
      const add = (local: IAutoMovieVector3, radius: number): void => {
      const point: IAutoMovieVector3 = place(
        segment.pose,
        place(shape.transform, local),
      );
      include({
        part: owner,
        cosine: -point.y,
        sine: AutoMovieCoreVector3.dot(point, forward),
        radius,
      });
    };
      switch (shape.kind) {
        case "sphere":
          add({ x: 0, y: 0, z: 0 }, shape.radius);
          break;
        case "capsule":
          for (const y of [-shape.halfLength, shape.halfLength])
            add({ x: 0, y, z: 0 }, shape.radius);
          break;
        case "box": {
          const h: IAutoMovieVector3 = shape.halfExtents;
          for (const x of [-h.x, h.x])
            for (const y of [-h.y, h.y])
              for (const z of [-h.z, h.z]) add({ x, y, z }, 0);
          break;
        }
        case "hull":
          for (const point of shape.points) add(point, 0);
          break;
      }
    }
  if (spans.length === 0) return null;
  let travel: number = 0;
  const offsets: number[] = [];
  const windows: { part: Part; start: number; end: number }[] = [];
  for (const { start, end, support } of spans) {
    const offset: number = travel - integral(support, start);
    offsets.push(offset);
    travel = offset + integral(support, end);
    const last = windows[windows.length - 1];
    if (last?.part === support.part) last.end = end / turn;
    else windows.push({ part: support.part, start: start / turn, end: end / turn });
  }
  const after = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    spans.length,
    (index: number): number => spans[index]!.end,
  );
  return {
    windows,
    at: (share: number): { height: number; travel: number } => {
      const angle: number = share * turn;
      const i: number = Math.min(spans.length - 1, after(angle));
      const s: ISupport = spans[i]!.support;
      return {
        height: height(s, angle),
        travel: offsets[i]! + integral(s, angle),
      };
    },
  };
}
