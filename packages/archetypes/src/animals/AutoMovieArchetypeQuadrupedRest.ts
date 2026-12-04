import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "./AutoMovieArchetypeQuadrupedRestPlan";
import { AutoMovieArchetypeQuadrupedSkeleton } from "./AutoMovieArchetypeQuadrupedSkeleton";
import { QuadrupedJoints } from "../internal/quadruped-anatomy/QuadrupedJoints";
import { QuadrupedPose } from "../internal/quadruped-placement/QuadrupedPose";
import type { QuadrupedPosePlan } from "../internal/quadruped-placement/QuadrupedPosePlan";
import { QuadrupedRestFloor } from "../internal/quadruped-footing/QuadrupedRestFloor";
import { QuadrupedRestLimb } from "../internal/quadruped-anatomy/QuadrupedRestLimb";

/** Plans an authored standing, sternal-rest and rise cycle for a quadruped. */
export namespace AutoMovieArchetypeQuadrupedRest {
  /**
   * Plans a symmetric sternal-rest cycle at fixed foot footprints.
   *
   * Each terminal-bar cap keeps its source X/Z position and adjusts height for
   * sole clearance as it rotates. The trunk determines the resting height. The
   * declared carriers keep attached parts and contacts on their bones
   * throughout the cycle. Descent reverses the authored rise geometry.
   *
   * @param animal Source rest model. Sample poses use independent records.
   * @param params Floor, clock, distal settings, phase windows and carriers.
   * @returns A finite clip with belly-contact, rise and standing event times
   *   and independently evaluated samples.
   * @throws {RangeError} If clock or geometry admission fails, or if a
   *   requested sample misses a foot goal or penetrates the floor.
   */
  export function plan<Id extends string, Dimension extends string>(
    animal: AutoMovieArchetype<Id, Dimension>,
    params: AutoMovieArchetypeQuadrupedRestPlan.IParams,
  ): AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, Dimension> {
    const floorY: number = params.floorY;
    const lowering: number = positive(
      params.loweringSeconds,
      "loweringSeconds",
    );
    const resting: number = params.restingSeconds;
    const rising: number = positive(params.risingSeconds, "risingSeconds");
    const pitch: number = params.restPitch;
    const tailAngle: number = params.tailDirection;
    if (Math.abs(tailAngle) > 180)
      throw new RangeError(
        "Rest tail direction must be within [-180, 180] degrees",
      );
    if (resting < 0 || Math.abs(pitch) >= 90)
      throw new RangeError(
        "Rest requires nonnegative hold time and |restPitch| < 90 degrees",
      );
    const riseStart: number = lowering + resting;
    const duration: number = riseStart + rising;
    const windows: Record<
      "body" | "fore" | "hind",
      AutoMovieArchetypeQuadrupedRestPlan.IWindow
    > = {
      body: window(params.windows.body),
      fore: window(params.windows.fore),
      hind: window(params.windows.hind),
    };
    const bodyProgress: (value: number) => number = prepareProgress(
      windows.body,
    );
    // Each limb's reader, at the limb's place in LIMBS.
    const limbProgress: readonly ((value: number) => number)[] =
      AutoMovieArchetypeQuadrupedBody.LIMBS.map(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): ((value: number) => number) =>
          prepareProgress(windows[limb.endsWith("Fore") ? "fore" : "hind"]),
      );
    const folded: Record<"fore" | "hind", readonly [number, number]> = {
      fore: directions(params.folded.fore),
      hind: directions(params.folded.hind),
    };
    const partCarriers: readonly (
      | AutoMovieArchetypeQuadrupedBody.Bone
      | undefined
    )[] = [...params.parts];
    const contactCarriers: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
      ...params.contacts,
    ];
    const prepared: QuadrupedPosePlan.IPrepared<Id, Dimension> = QuadrupedPose(
      animal,
      partCarriers,
      contactCarriers,
    );
    const neutral: readonly (IAutoMovieTransform | undefined)[] =
      prepared.read().frames;
    const neutralTail: IAutoMovieVector3 =
      AutoMovieEngineQuaternion.rotateVector(
        neutral[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail]!.rotation,
        {
          x: 0,
          y: 1,
          z: 0,
        },
      );
    const tailTurn: IAutoMovieTransform["rotation"] =
      AutoMovieEngineMath.rotationBetween(neutralTail, {
        x: 0,
        y: -Math.cos((tailAngle * Math.PI) / 180),
        z: Math.sin((tailAngle * Math.PI) / 180),
      });
    const tailBlend: (ratio: number) => IAutoMovieTransform["rotation"] =
      AutoMovieEngineQuaternion.prepareSlerp(
        tailTurn,
        AutoMovieEngineQuaternion.identity(),
      );
    const source: ReturnType<typeof QuadrupedJoints.read> =
      QuadrupedJoints.read(animal);
    const parts: readonly IAutoMovieModelPart[] = animal.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => structuredClone(part),
    );
    const floors: readonly QuadrupedRestFloor.PartFloor[] = QuadrupedRestFloor.preparePose(
      animal,
    );
    for (const [place, part] of animal.parts.entries())
      floors[place]!(part, part.transform);
    const trunk: IAutoMovieModelPart = bar("trunk");
    const tilt: (angleDeg: number) => IAutoMovieTransform["rotation"] =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    const restTurn: IAutoMovieTransform["rotation"] = tilt(pitch);
    // The barrel's cell binds its own geometry, which the clone above copied.
    const rotatedTrunk: IAutoMovieModelPart = {
      ...trunk,
      geometry: animal.parts.find(
        (part: IAutoMovieModelPart): boolean => part.id === "trunk",
      )!.geometry,
      transform: AutoMovieArchetypeFrame.move(
        { rotation: restTurn, translation: { x: 0, y: 0, z: 0 } },
        trunk.transform!,
      ),
    };
    const lowRoot: number =
      floorY -
      floors[
        animal.parts.findIndex(
          (part: IAutoMovieModelPart): boolean => part.id === "trunk",
        )
      ]!(rotatedTrunk, rotatedTrunk.transform);

    // The smallest sole correction preserves the reach of a source limb that
    // already stands straight; the remaining legs flex onto their own soles.
    // Raising every root by the largest correction could overextend that limb.
    const terminals: Partial<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieModelPart>
    > = {};
    const highRoot: number =
      floorY -
      Math.max(
        ...AutoMovieArchetypeQuadrupedBody.LIMBS.map(
          (limb: AutoMovieArchetypeQuadrupedBody.Limb): number => {
            const terminal: IAutoMovieModelPart = bar(
              AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
            );
            terminals[limb] = terminal;
            const place: number = animal.parts.findIndex(
              (part: IAutoMovieModelPart): boolean => part.id === terminal.id,
            );
            return floors[place]!(terminal, terminal.transform);
          },
        ),
      );
    if (lowRoot >= highRoot)
      throw new RangeError(
        "The actual trunk support does not lie below standing support",
      );
    const scale: number = Math.max(
      1,
      Math.abs(floorY),
      ...neutral.map((frame: IAutoMovieTransform | undefined): number =>
        AutoMovieEngineVector3.length(frame!.translation),
      ),
    );

    // A fixed number of rigid compositions and circle operations accumulates
    // binary64 error. This budget scales with coordinates, never with a desired
    // floor gap or a missed contact that should instead be refused.
    const roundoff: number = 256 * Number.EPSILON * scale;
    const standing: number =
      riseStart +
      rising *
        Math.max(
          windows.body.endShare,
          windows.fore.endShare,
          windows.hind.endShare,
        );
    return {
      duration,
      events: Object.freeze({
        bellyOn: lowering * (1 - windows.body.startShare),
        riseStart,
        bellyOff: riseStart + rising * windows.body.startShare,
        standing,
      }),
      sample,
    };

    /*
     * Evaluate the complete independently posed sample from its finite clock.
     */
    function sample(
      t: number,
    ): AutoMovieArchetypeQuadrupedRestPlan.ISample<Id, Dimension> {
      if (t < 0 || t > duration)
        throw new RangeError(
          `Rest sample time must be in [0, ${duration}] seconds`,
        );
      const phase: AutoMovieArchetypeQuadrupedRestPlan.ISample<
        Id,
        Dimension
      >["phase"] =
        t < lowering
          ? "lowering"
          : t < riseStart
            ? "resting"
            : t < standing
              ? "rising"
              : "standing";
      const u: number =
        phase === "lowering"
          ? 1 - t / lowering
          : phase === "resting"
            ? 0
            : (t - riseStart) / rising;
      const body: number = bodyProgress(u);
      const root: IAutoMovieTransform = {
        translation: { x: 0, y: lowRoot + (highRoot - lowRoot) * body, z: 0 },
        rotation: tilt(pitch * (1 - body)),
        scale: { x: 1, y: 1, z: 1 },
      };
      const placed: readonly (IAutoMovieTransform | undefined)[] =
        prepared.read(root).frames;
      // Each limb's foot, at the limb's place in LIMBS.
      const feet: IAutoMovieVector3[] = [];
      const limbs: {
        -readonly [K in AutoMovieArchetypeQuadrupedBody.Limb]: readonly IAutoMovieVector3[];
      } = {} as {
        -readonly [K in AutoMovieArchetypeQuadrupedBody.Limb]: readonly IAutoMovieVector3[];
      };
      for (const [place, limb] of AutoMovieArchetypeQuadrupedBody.LIMBS.entries()) {
        const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
          AutoMovieArchetypeQuadrupedBody.BONES[limb];
        const end: "fore" | "hind" = limb.endsWith("Fore") ? "fore" : "hind";
        const current: number = limbProgress[place]!(u);
        const points: readonly IAutoMovieVector3[] = source.limbs[limb];
        function angle(index: 2 | 3): number {
          const vector: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            points[index + 1]!,
            points[index]!,
          );
          const neutralAngle: number = Math.atan2(vector.z, -vector.y);
          const rest: number = folded[end][index - 2]!;
          const shortest: number = Math.atan2(
            Math.sin(neutralAngle - rest),
            Math.cos(neutralAngle - rest),
          );
          return rest + shortest * current;
        }
        const distal: [number, number] = [angle(2), angle(3)];
        if (Math.cos(distal[1]) <= 0)
          throw new RangeError(`Rest requires a downward terminal ${limb} bar`);
        const terminal: IAutoMovieModelPart = terminals[limb]!;
        const shape: IAutoMovieModelPart["geometry"] = terminal.geometry;
        if (
          shape.type !== "primitive" ||
          (shape.shape.type !== "cylinder" && shape.shape.type !== "capsule")
        )
          throw new RangeError(`Rest requires an actual terminal ${limb} bar`);
        const clearance: number =
          shape.shape.radius *
          (shape.shape.type === "capsule" ? 1 : Math.abs(Math.sin(distal[1])));
        const foot: IAutoMovieVector3 = {
          x: points[4]!.x,
          y: floorY + clearance,
          z: points[4]!.z,
        };
        feet[place] = foot;
        limbs[limb] = QuadrupedRestLimb(
          points,
          placed[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[0]!]]!
            .translation,
          foot,
          distal,
          end === "fore" ? -1 : 1,
        );
      }
      const tail: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        tailBlend(body),
        neutralTail,
      );
      const axial: QuadrupedPosePlan.Goals = {
        tail: { kind: "direction", direction: tail },
      };
      const samplePose: QuadrupedPosePlan.ISample<Id, Dimension> =
        prepared.sample(limbs, root, axial);
      const joints: readonly (
        | AutoMovieArchetypeQuadrupedRestPlan.Rotation
        | undefined
      )[] = samplePose.joints;
      const posed: AutoMovieArchetype<Id, Dimension> = samplePose.animal;
      const currentFrames: readonly (IAutoMovieTransform | undefined)[] =
        samplePose.frames;
      for (const [place, limb] of AutoMovieArchetypeQuadrupedBody.LIMBS.entries()) {
        const chain: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
          AutoMovieArchetypeQuadrupedBody.BONES[limb];
        const frame: IAutoMovieTransform = currentFrames[AutoMovieArchetypeQuadrupedSkeleton.INDEX[chain[3]!]]!;
        const neutralEnd: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          source.limbs[limb][4]!,
          source.limbs[limb][3]!,
        );
        const actual: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          frame.translation,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
            x: 0,
            y: AutoMovieEngineVector3.length(neutralEnd),
            z: 0,
          }),
        );
        const error: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(actual, feet[place]!),
        );
        if (error > roundoff)
          throw new RangeError(
            `Rest ${limb} misses its terminal goal by ${error} m`,
          );
      }
      let lowest: number = Infinity;
      let belly: number = Infinity;
      for (const [place, part] of posed.parts.entries()) {
        const clearance: number = floors[place]!(part, part.transform) - floorY;
        lowest = Math.min(lowest, clearance);
        if (part.id === "trunk") belly = clearance;
        if (clearance < -roundoff)
          throw new RangeError(
            `Rest ${part.id} penetrates its floor by ${-clearance} m`,
          );
      }
      if (phase === "resting" && Math.abs(belly) > roundoff)
        throw new RangeError(
          `Rest trunk misses its belly support by ${belly} m`,
        );
      return {
        kind: "sternal",
        animal: posed,
        joints,
        root,
        feet: new Map(
          AutoMovieArchetypeQuadrupedBody.LIMBS.map(
            (limb, place) => [limb, feet[place]!] as const,
          ),
        ),
        floorClearance: lowest,
        bellySupported: Math.abs(belly) <= roundoff,
        phase,
      };
    }

    /*
     * Require the source's bar rather than rebuilding a species profile: the
     * barrel its producer published, or a round bar.
     */
    function bar(
      bone: AutoMovieArchetypeQuadrupedBody.Bone,
    ): IAutoMovieModelPart {
      const part: IAutoMovieModelPart | undefined = parts.find(
        (each: IAutoMovieModelPart): boolean => each.id === bone,
      );
      if (
        part === undefined ||
        part.transform === null ||
        (bone !== "trunk" &&
          bone !== "hindquarters" &&
          (part.geometry.type !== "primitive" ||
            (part.geometry.shape.type !== "cylinder" &&
              part.geometry.shape.type !== "capsule")))
      )
        throw new RangeError(`Rest requires actual ${bone} bar geometry`);
      return part;
    }
  }
}

/*
 * Admit a positive transition clock without supplying a biological duration.
 */
function positive(value: number, name: string): number {
  if (value <= 0) throw new RangeError(`Rest ${name} must be positive`);
  return value;
}

/*
 * Copy one normalized movement window; zero-duration movement is not admitted.
 */
function window(
  value: AutoMovieArchetypeQuadrupedRestPlan.IWindow,
): AutoMovieArchetypeQuadrupedRestPlan.IWindow {
  const start: number = value.startShare;
  const end: number = value.endShare;
  if (start < 0 || end > 1 || start >= end)
    throw new RangeError("Rest movement windows require 0 <= start < end <= 1");
  return { startShare: start, endShare: end };
}

/*
 * Copy degree carriage as radians in a single-turn chart; terminal bars point
 * down.
 */
function directions(
  value: AutoMovieArchetypeQuadrupedRestPlan.IFoldedDirections,
): readonly [number, number] {
  const a: number = value.thirdDegrees;
  const b: number = value.fourthDegrees;
  if (Math.abs(a) > 180 || Math.abs(b) >= 90)
    throw new RangeError(
      "Rest distal directions require |third| <= 180 and |fourth| < 90 degrees",
    );
  return [(a * Math.PI) / 180, (b * Math.PI) / 180];
}

/*
 * A window holds either endpoint outside its movement and follows minimum jerk
 * inside.
 */
function prepareProgress(
  span: AutoMovieArchetypeQuadrupedRestPlan.IWindow,
): (value: number) => number {
  const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (value: number): number => {
    if (value <= span.startShare) return 0;
    if (value >= span.endShare) return 1;
    return profile(
      (value - span.startShare) / (span.endShare - span.startShare),
    ).s;
  };
}
