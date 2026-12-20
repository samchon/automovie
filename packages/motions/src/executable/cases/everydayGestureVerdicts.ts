import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFrame as humanHandPrepareFrame } from "../../internal/hand-placement/human-hand/prepareFrame";
import { humanFrameHeading } from "../../internal/reference-frames/humanFrameHeading";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionPlaceVerdicts } from "./MotionPlaceVerdicts";
import { everydayGestureSwings } from "./internal/everydayGestureSwings";

/**
 * The checks that a gesture performs its own goal, measured on the displayed
 * poses of its stroke (from `strokeStart` to `strokeEnd`), so a figure that
 * never made the gesture fails them:
 *
 * - `nod` and `shakeHead`: the head's pitch or yaw swings 5 to 20 degrees from
 *   its starting direction, the range of conversational head nods and shakes
 *   (Hadar, Steiner, Grant and Rose 1983, Hum Mov Sci 2:35), with as many
 *   swings as the stroke declares;
 * - `wave`: the palm faces forward within 30 degrees and moves side to side at
 *   least 2 cm, as many times as declared; `rubHands`: the palms stay together
 *   within 10 mm while sliding at least 1 cm; `beckon`: the palm faces up
 *   within 30 degrees and the index finger curls at least 40 degrees toward the
 *   palm, as many times as declared;
 * - `shrug`: the shoulder joints rise at least 1 cm; `squareShoulders`: they move
 *   back at least 5 mm; `slump`: the chest pitches forward at least 8 degrees;
 *   `chinLift`: the head pitches up at least 8 degrees;
 * - `raiseHand` and `cheer`: the hand stands above the head's crown; `stopPalm`:
 *   the palm faces forward within 30 degrees at shoulder height within 15 cm;
 *   `palmsUp`: both palms face up within 35 degrees;
 * - `scratchHead`: the index fingertip stays within 15 mm plus the finger's
 *   radius of the temple;
 * - `wave` and `stopPalm`: the palm is at the place the law names, read back from
 *   the pose at the stroke's middle as the nearest height, lateral and distance
 *   names.
 *
 * Thresholds other than the head range are provisional, set at about half of
 * each gesture's planned size so they test that the gesture happens, not its
 * exact size.
 * Parameter kind: The gesture.
 * Parameter performance: The performance.
 * Parameter body: The body.
 * Parameter start: Stroke start, film seconds.
 * Parameter end: Stroke end, film seconds.
 * Parameter cycles: The stroke's declared repetitions.
 * Returns: The verdicts; empty for gestures the capture already checks (point,
 * clap, touches, bow).
 */
export function everydayGestureVerdicts(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  performance: IAutoMovieMotionHumanPerformance.IView,
  body: IAutoMovieMotionHumanBody,
  start: number,
  end: number,
  cycles: number,
): IMotionCaptureCase.IVerdict[] {
  const times: number[] = [];
  for (let t: number = start; t <= end + 1e-9; t += 1 / 48) times.push(t);
  const mid: number = (start + end) / 2;
  // The subject's readers and the body's palm frames, held for every verdict.
  const bonesOf: ReturnType<typeof performance.bones> =
    performance.bones("a");
  const poseOf: ReturnType<typeof performance.pose> = performance.pose("a");
  const palms: Record<
    AutoMovieHumanSide,
    ReturnType<typeof humanHandPrepareFrame>
  > = {
    left: humanHandPrepareFrame(body, "left", "palm"),
    right: humanHandPrepareFrame(body, "right", "palm"),
  };
  function deg(r: number): number {
    return (r * 180) / Math.PI;
  }
  function forwardOf(
    t: number,
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieVector3 {
    return AutoMovieGeometryQuaternion.rotateVector(
      bonesOf(t)[AutoMovieGeometryBoneIndex[bone]]!.worldRotation,
      { x: 0, y: 0, z: 1 },
    );
  }
  function pitch(t: number, bone: AutoMovieHumanoidBone): number {
    return deg(Math.asin(Math.max(-1, Math.min(1, -forwardOf(t, bone).y))));
  }
  function yaw(t: number, bone: AutoMovieHumanoidBone): number {
    const forward: IAutoMovieVector3 = forwardOf(t, bone);
    return deg(Math.atan2(forward.x, forward.z));
  }
  function palm(t: number, side: AutoMovieHumanSide) {
    return palms[side](bonesOf(t));
  }
  function joint(t: number, bone: AutoMovieHumanoidBone): number {
    return (
      (poseOf(t).joints as IAutoMovieJointPose[]).find((j) => j.bone === bone)
        ?.flexion ?? 0
    );
  }
  function verdict(
    name: string,
    passed: boolean,
    detail: string,
  ): IMotionCaptureCase.IVerdict {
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
    // The law places the hand from the rig origin, not from the hips bone.
    const root = poseOf(mid).root;
    if (root === null) throw new Error("A performed pose has a root");
    return MotionPlaceVerdicts.at(
      name,
      body,
      {
        root: root.translation,
        yaw: humanFrameHeading(root.rotation),
      },
      "right",
      palm(mid, "right").point,
      expected,
    );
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
          : everydayGestureSwings(
              times.map((t: number): number => read(t) - base),
            );
      return [
        verdict(
          `${kind} amplitude in 5 to 20 deg`,
          amplitude >= 5 && amplitude <= 20,
          `${amplitude.toFixed(1)} deg`,
        ),
        verdict(
          `${kind} swings ${cycles}`,
          count === cycles,
          `${count} swings`,
        ),
      ];
    }
    case "wave": {
      const xs: number[] = times.map(
        (t: number): number => palm(t, "right").point.x,
      );
      const facingDeg: number = facing(palm(mid, "right").normal, {
        x: 0,
        y: 0,
        z: 1,
      });
      return [
        verdict(
          "palm faces forward",
          facingDeg <= 30,
          `${facingDeg.toFixed(1)} deg`,
        ),
        verdict(
          "hand sways at least 2 cm",
          Math.max(...xs) - Math.min(...xs) >= 0.02,
          `${((Math.max(...xs) - Math.min(...xs)) * 1000).toFixed(1)} mm`,
        ),
        verdict(
          `waves ${cycles}`,
          everydayGestureSwings(xs) === cycles,
          `${everydayGestureSwings(xs)} swings`,
        ),
        placed("hand at eye, outside, near", {
          height: "eye",
          lateral: "outside",
          distance: "near",
        }),
      ];
    }
    case "beckon": {
      const curl: number[] = times.map((t: number): number =>
        joint(t, "rightIndexIntermediate"),
      );
      const up: number = facing(palm(mid, "right").normal, {
        x: 0,
        y: 1,
        z: 0,
      });
      return [
        verdict("palm faces up", up <= 30, `${up.toFixed(1)} deg`),
        verdict(
          "index curls at least 40 deg",
          Math.max(...curl) - Math.min(...curl) >= 40,
          `${(Math.max(...curl) - Math.min(...curl)).toFixed(1)} deg`,
        ),
        verdict(
          `beckons ${cycles}`,
          everydayGestureSwings(curl) === cycles,
          `${everydayGestureSwings(curl)} curls`,
        ),
      ];
    }
    case "rubHands": {
      const gaps: number[] = times.map((t: number): number =>
        Math.abs(
          AutoMovieGeometryVector3.dot(
            AutoMovieGeometryVector3.subtract(
              palm(t, "left").point,
              palm(t, "right").point,
            ),
            palm(t, "right").normal,
          ),
        ),
      );
      const slide: number[] = times.map(
        (t: number): number =>
          palm(t, "right").point.y - palm(t, "left").point.y,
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
        bonesOf(mid)[AutoMovieGeometryBoneIndex.rightUpperArm]!.worldPosition.y -
        bonesOf(0)[AutoMovieGeometryBoneIndex.rightUpperArm]!.worldPosition.y;
      return [
        verdict(
          "shoulders rise at least 1 cm",
          rise >= 0.01,
          `${(rise * 1000).toFixed(1)} mm`,
        ),
      ];
    }
    case "squareShoulders": {
      const back: number =
        bonesOf(0)[AutoMovieGeometryBoneIndex.rightUpperArm]!.worldPosition.z -
        bonesOf(mid)[AutoMovieGeometryBoneIndex.rightUpperArm]!.worldPosition.z;
      return [
        verdict(
          "shoulders move back at least 5 mm",
          back >= 0.005,
          `${(back * 1000).toFixed(1)} mm`,
        ),
      ];
    }
    case "slump": {
      const change: number = pitch(mid, "chest") - pitch(0, "chest");
      return [
        verdict(
          "chest pitches forward at least 8 deg",
          change >= 8,
          `${change.toFixed(1)} deg`,
        ),
      ];
    }
    case "chinLift": {
      const change: number = pitch(0, "head") - pitch(mid, "head");
      return [
        verdict(
          "head pitches up at least 8 deg",
          change >= 8,
          `${change.toFixed(1)} deg`,
        ),
      ];
    }
    case "raiseHand":
    case "cheer": {
      const crown = body.surfaces.regions.crown;
      const bones: IAutoMovieResolvedBones = bonesOf(mid);
      const top: number =
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          crown,
        )(bones[AutoMovieGeometryBoneIndex[crown.bone]]!).point.y;
      const hand: number =
        bones[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition.y;
      return [
        verdict(
          "hand above the head",
          hand > top,
          `${((hand - top) * 1000).toFixed(1)} mm above`,
        ),
      ];
    }
    case "stopPalm": {
      const p = palm(mid, "right");
      const height: number = Math.abs(
        p.point.y -
          bonesOf(mid)[AutoMovieGeometryBoneIndex.rightUpperArm]!.worldPosition
            .y,
      );
      const facingDeg: number = facing(p.normal, { x: 0, y: 0, z: 1 });
      return [
        verdict(
          "palm faces forward",
          facingDeg <= 30,
          `${facingDeg.toFixed(1)} deg`,
        ),
        verdict(
          "palm at shoulder height",
          height <= 0.15,
          `${(height * 1000).toFixed(1)} mm off`,
        ),
        placed("hand at shoulder, inside, far", {
          height: "shoulder",
          lateral: "inside",
          distance: "far",
        }),
      ];
    }
    case "palmsUp":
      return (["left", "right"] as const).map((side) => {
        const up: number = facing(palm(mid, side).normal, { x: 0, y: 1, z: 0 });
        return verdict(
          `${side} palm faces up`,
          up <= 35,
          `${up.toFixed(1)} deg`,
        );
      });
    case "scratchHead": {
      const temple = body.surfaces.regions.templeRight;
      const bones: IAutoMovieResolvedBones = bonesOf(mid);
      const at: IAutoMovieVector3 =
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          temple,
        )(bones[AutoMovieGeometryBoneIndex[temple.bone]]!).point;
      const tip: IAutoMovieVector3 = humanHandPrepareFrame(
        body,
        "right",
        "indexTip",
        "flat",
      )(bones).point;
      return [
        verdict(
          "fingertip at the temple",
          AutoMovieGeometryVector3.length(
            AutoMovieGeometryVector3.subtract(tip, at),
          ) <=
            0.015 + 0.012,
          `${(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(tip, at)) * 1000).toFixed(1)} mm`,
        ),
      ];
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
