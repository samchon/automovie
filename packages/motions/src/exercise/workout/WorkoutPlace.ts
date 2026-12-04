import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieMotionHumanWorkoutPlace,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFloorRestHeight } from "../../posture/internal/prepareHumanFloorRestHeight";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { GymnasticsWheel } from "../../sport/internal/GymnasticsWheel";
import { exerciseKeyPosed } from "../../internal/exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyAt } from "../../internal/exercise-keys/prepareExerciseKeyAt";
import { prepareExerciseKeyMean } from "../../internal/exercise-keys/prepareExerciseKeyMean";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";

/*
 * The place the bearing bones keep.
 * Parameter props: The action's context, the kind, the standing posture the
 * exercise is entered from, the first key, and the prop's place when one
 * bears the body.
 * Parameter keepFloorPins: Whether the exercise is carrying forward its bearing
 * pins from a held floor stance.
 * Returns: World metres.
 * When a hanging kind names no bar to hang from.
 */
export function WorkoutPlace(
  props: IAutoMovieMotionHumanWorkoutPlace.IOfProps,
  keepFloorPins: boolean = false,
): IAutoMovieVector3 {
  const context: Pick<IAutoMovieMotionHumanActionContext, OfContext> =
    props.context;
  function unhung(): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: null,
      reason: "a hanging exercise hangs from a bar, and it names none",
      fix: 'name the bar it hangs from in on, { prop, affordance: "bar" }, as AutoMovieArchetypePullUpBar.create declares it',
    });
  }
  const body: IAutoMovieMotionHumanBody = context.body;
  const kind: IAutoMovieMotionHumanWorkoutKind = props.kind;
  const standing: IAutoMovieMotionHumanPosture = props.standing;
  const borne: IAutoMovieVector3 | null = props.borne;
  const yaw: number = standing.yaw;
  const based: IAutoMovieMotionHumanPosture = exerciseKeyPosed(
    props.first,
    yaw,
  );
  function pelvis(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      body.rest[AutoMovieEngineBoneIndex.hips]!,
    );
  }
  const stood: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    standing.root,
    pelvis(standing),
  );
  const hips: IAutoMovieVector3 =
    borne === null ? stood : { x: borne.x, y: stood.y, z: borne.z };
  // Where the entry shows the bearing bones: a stance is kept there, not
  // where the keys' own joints would stand it.
  const pins: readonly AutoMovieHumanoidBone[] = kind.pin
    .map(
      (pin: IAutoMovieMotionHumanExerciseKey.Pin): AutoMovieHumanoidBone =>
        pin === "gripLeft" || pin === "gripRight"
          ? body.surfaces.sockets[pin].bone
          : pin,
    )
    .filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
  const readPins: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    pins,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const at: ReturnType<typeof prepareExerciseKeyAt>[] = kind.pin.map(
    (
      pin: IAutoMovieMotionHumanExerciseKey.Pin,
    ): ReturnType<typeof prepareExerciseKeyAt> =>
      prepareExerciseKeyAt(body, pin),
  );
  const meanHips: ReturnType<typeof prepareExerciseKeyMean> =
    prepareExerciseKeyMean(body, HIPS);
  const meanPins: ReturnType<typeof prepareExerciseKeyMean> =
    prepareExerciseKeyMean(body, kind.pin);
  const keyFrom: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  function shown(): IAutoMovieVector3 {
    const entered: IAutoMovieResolvedBones = readPins(context.entry.pose);
    return AutoMovieEngineVector3.scale(
      at.reduce(
        (
          sum: IAutoMovieVector3,
          read: ReturnType<typeof prepareExerciseKeyAt>,
        ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, read(entered)),
        { x: 0, y: 0, z: 0 },
      ),
      1 / kind.pin.length,
    );
  }
  if (kind.anchor === "stance" || keepFloorPins) return shown();
  // Feet or toes that bear on the floor on their soles are as high above
  // it as when the body stands on them, and hands as high as a laid palm's
  // wrist; a body that bears on its trunk, or on the sides of its feet as
  // a side plank does, is rested by its shapes.
  function grounded(): number | null {
    if (kind.anchor !== "hips" || kind.raise !== undefined || borne !== null)
      return null;
    const keyed: IAutoMovieResolvedBones = readPins(resolve(based).pose);
    const soles: boolean = kind.pin.every(
      (bone: IAutoMovieMotionHumanExerciseKey.Pin): boolean =>
        bone !== "gripLeft" &&
        bone !== "gripRight" &&
        /(Foot|Toes)$/.test(bone) &&
        AutoMovieEngineQuaternion.rotateVector(
          keyed[AutoMovieEngineBoneIndex[bone]]!.worldRotation,
          {
            x: 0,
            y: 1,
            z: 0,
          },
        ).y > Math.SQRT1_2,
    );
    return soles
      ? shown().y
      : kind.pin.every((bone: IAutoMovieMotionHumanExerciseKey.Pin): boolean =>
        bone.endsWith("Hand"),
      )
        ? GymnasticsWheel.laid(body)
        : null;
  }

  // A body on a raised support (a bench, a seat, a saddle) has its hip
  // joints as high above it as they are above the floor when it lies
  // flat: resting the key's own shapes on the floor first would count
  // the legs that hang beside a bench and float the body by their length
  // (0.51 m on the first run of the supported test).
  const raised: number | null = borne?.y ?? kind.raise?.(body) ?? null;
  const restHeight: ReturnType<typeof prepareHumanFloorRestHeight> =
    prepareHumanFloorRestHeight(body);
  const under: IAutoMovieVector3 = pelvis(based);
  function lain(): number {
    const flat: IAutoMovieMotionHumanPosture = exerciseKeyPosed(
      keyFrom({ pitch: -90 }, {}),
      yaw,
    );
    return restHeight(flat) + meanHips(flat).y;
  }

  // Where the bearing bones are when the first posture rests on the
  // floor, or on its raised support, with the pelvis over its place.
  function floored(): IAutoMovieVector3 {
    return meanPins({
      ...based,
      root: {
        x: hips.x - under.x,
        y:
          raised === null
            ? restHeight(based)
            : raised + lain() - meanHips(based).y,
        z: hips.z - under.z,
      },
    });
  }

  // A bar's place: the prop's with the joints' own height above it, the
  // places a support exercise's bars stand at beside the place stood on,
  // or an imagined support under a kind done on equipment (the body
  // rested on the floor); a hanging kind hangs only from a bar it names.
  function barred(height: number): IAutoMovieVector3 {
    const beside: IAutoMovieVector3 = meanPins({
      ...based,
      root: {
        x: hips.x - under.x,
        y: 0,
        z: hips.z - under.z,
      },
    });
    return { x: beside.x, y: height + (kind.rise?.(body) ?? 0), z: beside.z };
  }
  const rested: IAutoMovieVector3 =
    kind.anchor === "hips"
      ? floored()
      : borne !== null
        ? { ...borne, y: borne.y + (kind.rise?.(body) ?? 0) }
        : kind.bars !== undefined
          ? barred(kind.bars(body))
          : kind.rise !== undefined
            ? floored()
            : unhung();
  const floor: number | null = grounded();
  return floor === null ? rested : { ...rested, y: floor };
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry";

/*
 * The hip joints, by which a body on a raised support is placed.
 */
const HIPS: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
];
