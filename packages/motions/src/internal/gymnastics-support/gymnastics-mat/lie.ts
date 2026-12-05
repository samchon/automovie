import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanGymnasticsMat, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanBody, IAutoMovieResolveCenterOfMass, IAutoMovieMotionHumanLieDown, IAutoMovieVector3 } from "@automovie/interface";
import { LIE_DOWN_POSES } from "../../floor-support/recovery/LIE_DOWN_POSES";
import { prepareHumanSampledTrajectory } from "../../posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareHumanShapeBlend } from "../../pose-shape-blend/prepareHumanShapeBlend";
import type { IPreparedGymnasticsFrame } from "../IPreparedGymnasticsFrame";
import { prepareGymnasticsFrame } from "../prepareGymnasticsFrame";

import { prepareCentre as gymnasticsFlightPrepareCentre } from "../../airborne-motion/gymnastics-flight/prepareCentre";
import { SETTLE as GYMNASTICS_MAT_SETTLE } from "./SETTLE";

/*
 * Coming down lying on a landing surface after a jump over a bar: the high
 * jump's and the pole vault's landing on the mat.
 *
 * From the touchdown, the body turns on to lie over `SETTLE` seconds: its tip
 * goes to the lying tip nearest the one it landed at, on the back or on the
 * front, as its turn in the air brought it, its joints to `lieDown`'s posture
 * for that side, and it keeps resting on the surface, the root's height putting
 * the lowest of its collision shapes on it at every instant. Its centre carries
 * the touchdown's horizontal velocity out over the same seconds and stops. It
 * then lies still.
 *
 * First pass: the surface does not give, so the fall's vertical speed stops at
 * the touchdown (a mat's give over a few tenths of a second is not shown); the
 * body slides on the surface as its centre slows.
 */

/**
 * The posture after a touchdown on the back.
 * Parameter props: The body, its mass model, the touchdown posture written by
 * joints with no roll, the centre's velocity at the touchdown, m/s, and the
 * surface's height, world metres.
 * Returns: The posture at seconds since the touchdown, in [0, SETTLE + HOLD];
 * the last one beyond. Optional second/third arguments borrow the
 * synchronous parent's exact FK source and genuine ROM projector, without
 * retaining either.
 */
export function lie(
  props: IAutoMovieMotionHumanGymnasticsMat.ILieProps & {
    /**
     * Root height that keeps the displayed silhouette on a finite face.
     */
    support?(posture: IAutoMovieMotionHumanPosture, t: number): number;
  },
): (
  t: number,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture {
  const body: IAutoMovieMotionHumanBody = props.body;
  const model: IAutoMovieResolveCenterOfMass.IModel = props.model;
  const prepareFrame: ReturnType<typeof prepareGymnasticsFrame> =
    prepareGymnasticsFrame(body, model);
  const from: IAutoMovieMotionHumanPosture = props.from;
  // The lying tip nearest the landing tip, an odd multiple of 90 degrees:
  // on the back at -90 plus whole turns, on the front at +90.
  const tip: number = 180 * Math.round((from.pitch - 90) / 180) + 90;
  const back: boolean = Math.abs((((tip + 90) % 360) + 360) % 360) < 1;
  const lain: IAutoMovieMotionHumanLieDown.IPose = back
    ? LIE_DOWN_POSES.supine
    : LIE_DOWN_POSES.prone;
  const centre: IAutoMovieVector3 = gymnasticsFlightPrepareCentre(
    body,
    model,
  )(from);
  const blend: (weight: number) => IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanShapeBlend(from.joints, lain.joints);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const carried: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(GYMNASTICS_MAT_SETTLE);
  const settledProgress: number = share(1);
  const settledCarry: number = carried(GYMNASTICS_MAT_SETTLE);
  function pose(t: number): IAutoMovieMotionHumanPosture {
    t = Math.min(GYMNASTICS_MAT_SETTLE, Math.max(0, t));
    const resting: boolean = t === GYMNASTICS_MAT_SETTLE;
    const u: number = resting ? settledProgress : share(t / GYMNASTICS_MAT_SETTLE);
    const joints: IAutoMovieMotionHumanPosture["joints"] = blend(
      resting ? 1 : u,
    );
    return {
      ...from,
      pitch: from.pitch + (tip - from.pitch) * u,
      joints,
      root: { x: 0, y: 0, z: 0 },
    };
  }
  function read(
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture {
    const posed: IAutoMovieMotionHumanPosture = pose(t);

    // The centre's floor place, carried out from the touchdown.
    const carry: number =
      t === GYMNASTICS_MAT_SETTLE ? settledCarry : carried(t);
    const frame: IPreparedGymnasticsFrame = prepareFrame(
      posed,
      {
        x: centre.x + props.velocity.x * carry,
        y: 0,
        z: centre.z + props.velocity.z * carry,
      },
      projection,
    );

    // The frame owns this fresh raw root; transfer it after final floor placement.
    frame.posture.root.y =
      props.support === undefined
        ? props.height + frame.floor()
        : props.support(frame.posture, t);
    return frame.posture;
  }
  if (props.support === undefined) {
    const held: IAutoMovieMotionHumanPosture = read(GYMNASTICS_MAT_SETTLE);
    return (t, projection) =>
      t >= GYMNASTICS_MAT_SETTLE ? structuredClone(held) : read(Math.max(0, t), projection);
  }
  const placement: (t: number) => number[] = prepareHumanSampledTrajectory({
    start: 0,
    end: GYMNASTICS_MAT_SETTLE,
    sample: (t: number): readonly number[] => {
      const { x, y, z }: IAutoMovieVector3 = read(t).root;
      return [x, y, z];
    },
    tolerance: { kind: "absolute", absolute: 0.0005 },
    step: 1 / 120,
  });
  return (t: number): IAutoMovieMotionHumanPosture => {
    const [x, y, z]: number[] = placement(t);
    return { ...pose(t), root: { x: x!, y: y!, z: z! } };
  };
}
