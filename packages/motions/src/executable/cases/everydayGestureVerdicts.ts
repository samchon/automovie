import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { MotionPlaceVerdicts } from "./MotionPlaceVerdicts";
import { everydayGestureSwings } from "./internal/everydayGestureSwings";
import { requireValue } from "./requireValue";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * The checks that a gesture performs its own goal, measured on the displayed
 * poses of its stroke (from `strokeStart` to `strokeEnd`) using retained
 * compiler frames and clinical pose samples.
 */
export function everydayGestureVerdicts(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  reader: IAutoMoviePerformanceReader,
  start: number,
  end: number,
  cycles: number,
): IMotionCaptureCase.IVerdict[] {
  const times: number[] = [];
  for (let t: number = start; t <= end + 1e-9; t += 1 / 48) times.push(t);
  const mid: number = (start + end) / 2;
  const entry: number = reader.interval.start;
  function deg(r: number): number {
    return (r * 180) / Math.PI;
  }
  function frame(
    filmSecond: number,
    type: "joint" | "site",
    name: string,
  ): IAutoMoviePerformanceReader.IFrame {
    const sample = requireValue(reader.read({ filmSecond }));
    const actor = sample.performers.find((row) => row.id === "a");
    const found = actor?.frames.find(
      (row) => row.type === type && row.path.length === 1 && row.path[0] === name,
    );
    if (found === undefined)
      throw new Error(`Missing retained ${type} frame ${name} at ${filmSecond} s.`);
    return found;
  }
  function forwardOf(t: number, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return AutoMovieGeometryQuaternion.rotateVector(frame(t, "joint", bone).world.rotation, FORWARD);
  }
  function pitch(t: number, bone: AutoMovieHumanoidBone): number {
    return deg(Math.asin(Math.max(-1, Math.min(1, -forwardOf(t, bone).y))));
  }
  function yaw(t: number, bone: AutoMovieHumanoidBone): number {
    const forward: IAutoMovieVector3 = forwardOf(t, bone);
    return deg(Math.atan2(forward.x, forward.z));
  }
  function palm(t: number, side: AutoMovieHumanSide) {
    const f = frame(t, "site", side === "left" ? "palmLeft" : "palmRight");
    return {
      point: f.world.translation,
      normal: AutoMovieGeometryQuaternion.rotateVector(f.world.rotation, UP),
    };
  }
  function joint(t: number, bone: AutoMovieHumanoidBone): number {
    return FamilyCaseKit.angle(reader, "a", t, bone, 0);
  }
  function verdict(name: string, passed: boolean, detail: string): IMotionCaptureCase.IVerdict {
    return { name, passed, detail };
  }
  function facing(v: IAutoMovieVector3, d: IAutoMovieVector3): number {
    return deg(
      Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            AutoMovieGeometryVector3.dot(
              AutoMovieGeometryVector3.normalize(v),
              AutoMovieGeometryVector3.normalize(d),
            ),
          ),
        ),
      ),
    );
  }
  function placed(
    name: string,
    expected: IAutoMovieMotionHumanTargetGridGrid,
  ): IMotionCaptureCase.IVerdict {
    return MotionPlaceVerdicts.at(name, "right", expected);
  }
  switch (kind) {
    case "nod":
    case "shakeHead": {
      const read =
        kind === "nod"
          ? (t: number): number => pitch(t, "head")
          : (t: number): number => yaw(t, "head");
      const base: number = read(start);
      const signal: number[] = times.map((t: number): number =>
        kind === "nod" ? read(t) - base : Math.abs(read(t) - base),
      );
      const amplitude: number = Math.max(...signal.map(Math.abs));
      const count: number =
        kind === "nod"
          ? everydayGestureSwings(signal)
          : everydayGestureSwings(times.map((t: number): number => read(t) - base));
      return [
        verdict(`${kind} amplitude in 5 to 20 deg`, amplitude >= 5 && amplitude <= 20, `${amplitude.toFixed(1)} deg`),
        verdict(`${kind} swings ${cycles}`, count === cycles, `${count} swings`),
      ];
    }
    case "wave": {
      const xs: number[] = times.map((t: number): number => palm(t, "right").point.x);
      const facingDeg: number = facing(palm(mid, "right").normal, FORWARD);
      return [
        verdict("palm faces forward", facingDeg <= 30, `${facingDeg.toFixed(1)} deg`),
        verdict(
          "hand sways at least 2 cm",
          Math.max(...xs) - Math.min(...xs) >= 0.02,
          `${((Math.max(...xs) - Math.min(...xs)) * 1000).toFixed(1)} mm`,
        ),
        verdict(`waves ${cycles}`, everydayGestureSwings(xs) === cycles, `${everydayGestureSwings(xs)} swings`),
        placed("hand at eye, outside, near", { height: "eye", lateral: "outside", distance: "near" }),
      ];
    }
    case "beckon": {
      const curl: number[] = times.map((t: number): number => joint(t, "rightIndexIntermediate"));
      const up: number = facing(palm(mid, "right").normal, UP);
      return [
        verdict("palm faces up", up <= 30, `${up.toFixed(1)} deg`),
        verdict(
          "index curls at least 40 deg",
          Math.max(...curl) - Math.min(...curl) >= 40,
          `${(Math.max(...curl) - Math.min(...curl)).toFixed(1)} deg`,
        ),
        verdict(`beckons ${cycles}`, everydayGestureSwings(curl) === cycles, `${everydayGestureSwings(curl)} curls`),
      ];
    }
    case "rubHands": {
      const gaps: number[] = times.map((t: number): number =>
        Math.abs(
          AutoMovieGeometryVector3.dot(
            AutoMovieGeometryVector3.subtract(palm(t, "left").point, palm(t, "right").point),
            palm(t, "right").normal,
          ),
        ),
      );
      const slide: number[] = times.map(
        (t: number): number => palm(t, "right").point.y - palm(t, "left").point.y,
      );
      return [
        verdict(
          "palms together",
          Math.max(...gaps) <= 0.01,
          `${(Math.max(...gaps) * 1000).toFixed(1)} mm apart across the palms at most`,
        ),
        verdict(
          "palms slide at least 1 cm",
          Math.max(...slide) - Math.min(...slide) >= 0.01,
          `${((Math.max(...slide) - Math.min(...slide)) * 1000).toFixed(1)} mm`,
        ),
      ];
    }
    case "shrug": {
      const rise: number =
        frame(mid, "joint", "rightUpperArm").world.translation.y -
        frame(entry, "joint", "rightUpperArm").world.translation.y;
      return [verdict("shoulders rise at least 1 cm", rise >= 0.01, `${(rise * 1000).toFixed(1)} mm`)];
    }
    case "squareShoulders": {
      const back: number =
        frame(entry, "joint", "rightUpperArm").world.translation.z -
        frame(mid, "joint", "rightUpperArm").world.translation.z;
      return [verdict("shoulders move back at least 5 mm", back >= 0.005, `${(back * 1000).toFixed(1)} mm`)];
    }
    case "slump": {
      const change: number = pitch(mid, "chest") - pitch(entry, "chest");
      return [verdict("chest pitches forward at least 8 deg", change >= 8, `${change.toFixed(1)} deg`)];
    }
    case "chinLift": {
      const change: number = pitch(entry, "head") - pitch(mid, "head");
      return [verdict("head pitches up at least 8 deg", change >= 8, `${change.toFixed(1)} deg`)];
    }
    case "raiseHand":
    case "cheer": {
      const top: number = frame(mid, "site", "crown").world.translation.y;
      const hand: number = frame(mid, "joint", "rightHand").world.translation.y;
      return [verdict("hand above the head", hand > top, `${((hand - top) * 1000).toFixed(1)} mm above`)];
    }
    case "stopPalm": {
      const p = palm(mid, "right");
      const height: number = Math.abs(
        p.point.y - frame(mid, "joint", "rightUpperArm").world.translation.y,
      );
      const facingDeg: number = facing(p.normal, FORWARD);
      return [
        verdict("palm faces forward", facingDeg <= 30, `${facingDeg.toFixed(1)} deg`),
        verdict("palm at shoulder height", height <= 0.15, `${(height * 1000).toFixed(1)} mm off`),
        placed("hand at shoulder, inside, far", { height: "shoulder", lateral: "inside", distance: "far" }),
      ];
    }
    case "palmsUp":
      return (["left", "right"] as const).map((side) => {
        const up: number = facing(palm(mid, side).normal, UP);
        return verdict(`${side} palm faces up`, up <= 35, `${up.toFixed(1)} deg`);
      });
    case "scratchHead": {
      const at = frame(mid, "site", "templeRight").world.translation;
      const tip = frame(mid, "site", "indexTipRight").world.translation;
      const distance = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(tip, at));
      return [verdict("fingertip at the temple", distance <= 0.015 + 0.012, `${(distance * 1000).toFixed(1)} mm`)];
    }
    case "fistPump":
    case "point":
    case "clap":
    case "touchFace":
    case "pushGlasses":
    case "palmsTogether":
    case "thumbsDown":
    case "bow":
      return [];
  }
}
