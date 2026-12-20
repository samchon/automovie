import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFrame as humanHandPrepareFrame } from "../../internal/hand-placement/human-hand/prepareFrame";
import { GESTURE_STROKES } from "../../internal/human-gesture/GESTURE_STROKES";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayGestureVerdicts } from "./everydayGestureVerdicts";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * The gesture cases of `everydayCases` (`everyday-gesture-<kind>`): each
 * gesture at rest, mid-preparation, the stroke's start, middle and end,
 * mid-retraction and the end, with the verdicts `everydayCases` lists.
 * Parameter context: Build the body's case context on the first selection.
 * Parameter suffix: The body's case-name suffix.
 * Parameter only: Select by the full case name before planning the gesture.
 * Returns: The cases.
 */
export function* everydayGestureCases(
  context: () => everydayCaseKit.IContext,
  suffix: string,
  only?: (name: string) => boolean,
): Generator<IMotionCaptureCase> {
  let c: everydayCaseKit.IContext | undefined;
  const within: typeof everydayVerdicts.within = everydayVerdicts.within;
  const { figure, event, angle } = everydayCaseKit;
  const goal: IAutoMovieVector3 = { x: 1.5, y: 2.2, z: 3 };
  const kinds: IAutoMovieMotionHumanGestureStroke.Kind[] = [
    "wave",
    "raiseHand",
    "cheer",
    "stopPalm",
    "point",
    "palmsUp",
    "beckon",
    "clap",
    "rubHands",
    "touchFace",
    "pushGlasses",
    "scratchHead",
    "shrug",
    "nod",
    "shakeHead",
    "bow",
    "chinLift",
    "squareShoulders",
    "slump",
  ];
  let tipFlat: ReturnType<typeof humanHandPrepareFrame> | undefined;
  function prepareRegion(
    region: IAutoMovieHumanoidSurfaces.IFrame,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
    const place: ReturnType<
      typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > =
      AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        region,
      );
    const index: number = AutoMovieGeometryBoneIndex[region.bone];
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
      place(bones[index]!).point;
  }
  for (const kind of kinds) {
    const name: string = `everyday-gesture-${kind}${suffix}`;
    if (only !== undefined && !only(name)) continue;
    c ??= context();
    const { man, body } = c;
    let performance: IAutoMovieMotionHumanPerformance.IView;
    try {
      performance = everydayCaseKit.one(
        c,
        AutoMovieMotionHumanChain.subject("a").play({
          name: "gesture",
          template: AutoMovieMotionHumanEveryday.gesture,
          params: {
            kind,
            ...(kind === "point"
              ? { target: { kind: "point", at: goal, frame: "world" } }
              : {}),
          },
        }),
      );
    } catch (error: unknown) {
      yield FamilyCaseKit.refused(name, error);
      continue;
    }
    const s: number = event(performance, "a", 0, "strokeStart");
    const e: number = event(performance, "a", 0, "strokeEnd");
    const r: number = event(performance, "a", 0, "retract");
    const end: number = performance.segments("a")[0]!.end;
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const verdicts: IMotionCaptureCase.IVerdict[] = everydayVerdicts.standard(
      performance,
      "a",
      body,
    );
    // An arm carried to and from its stroke swings from the shoulder: an
    // elbow that moves faster than 2.5 m/s has flipped to the other side.
    const travel: ReturnType<typeof everydayVerdicts.elbowTravel> =
      everydayVerdicts.elbowTravel(bonesOf, s, r, end);
    for (const side of ["left", "right"] as const)
      verdicts.push(
        within(
          `${side} elbow travel per frame outside the stroke`,
          travel[side],
          2.5 / 24,
          "mm",
        ),
      );
    if (kind === "point") {
      const mid: IAutoMovieResolvedBones = bonesOf((s + e) / 2);
      const tipPoint: ReturnType<typeof humanHandPrepareFrame> =
        humanHandPrepareFrame(body, "right", "indexTip", "point");
      const eye: IAutoMovieVector3 =
        mid[AutoMovieGeometryBoneIndex.rightEye]!.worldPosition;
      verdicts.push(
        within(
          "fingertip on the eye-to-target line",
          angle(
            AutoMovieGeometryVector3.subtract(tipPoint(mid).point, eye),
            AutoMovieGeometryVector3.subtract(goal, eye),
          ),
          2,
          "deg",
        ),
      );
    }
    if (kind === "touchFace" || kind === "pushGlasses") {
      const mid: IAutoMovieResolvedBones = bonesOf((s + e) / 2);
      tipFlat ??= humanHandPrepareFrame(body, "right", "indexTip", "flat");
      const at: IAutoMovieVector3 = prepareRegion(
        kind === "touchFace" ? body.surfaces.regions.forehead : body.surfaces.regions.noseBridge,
      )(mid);
      verdicts.push(
        within(
          "fingertip at the face region",
          AutoMovieGeometryVector3.length(
            AutoMovieGeometryVector3.subtract(tipFlat(mid).point, at),
          ),
          0.015 + 0.012,
          "mm",
        ),
      );
    }
    if (kind === "bow") {
      const margin: number = everydayVerdicts.prepareStability(
        performance,
        "a",
        body,
      )((s + e) / 2);
      verdicts.push({
        name: "bowed body balanced over the feet",
        passed: margin >= 0,
        detail: `${(margin * 1000).toFixed(1)} mm margin`,
      });
    }
    verdicts.push(
      ...everydayGestureVerdicts(
        kind,
        performance,
        body,
        s,
        e,
        GESTURE_STROKES[kind].count,
      ),
    );
    if (kind === "clap") {
      const palmLeft: ReturnType<typeof humanHandPrepareFrame> =
        humanHandPrepareFrame(body, "left", "palm");
      const palmRight: ReturnType<typeof humanHandPrepareFrame> =
        humanHandPrepareFrame(body, "right", "palm");
      for (let k: number = 0; k < 4; k++) {
        const b: IAutoMovieResolvedBones = bonesOf(
          s + ((k + 0.5) / 4) * (e - s),
        );
        verdicts.push(
          within(
            `palms meet on beat ${k + 1}`,
            AutoMovieGeometryVector3.length(
              AutoMovieGeometryVector3.subtract(
                palmLeft(b).point,
                palmRight(b).point,
              ),
            ),
            0.01,
            "mm",
          ),
        );
      }
    }
    yield {
      name,
      times: [
        { time: 0, label: "rest" },
        { time: s / 2, label: "prepare" },
        { time: s, label: "stroke start" },
        { time: (s + e) / 2, label: "stroke" },
        { time: e, label: "stroke end" },
        { time: (r + end) / 2, label: "retract" },
        { time: end, label: "end" },
      ],
      performers: [figure(performance, "a", man)],
      ...(kind === "point"
        ? { targets: [{ at: goal, radius: 0.05, color: 0xd04040 }] }
        : {}),
      verdicts,
    };
  }
}
