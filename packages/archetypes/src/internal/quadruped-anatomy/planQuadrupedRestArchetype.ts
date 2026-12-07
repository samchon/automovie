import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { QuadrupedRestFloorPartFloor } from "../quadruped-footing/QuadrupedRestFloorPartFloor";
import { preparePoseQuadrupedRestFloor } from "../quadruped-footing/preparePoseQuadrupedRestFloor";
import type { IQuadrupedPosePlanPrepared } from "../quadruped-placement/IQuadrupedPosePlanPrepared";
import type { IQuadrupedPosePlanSample } from "../quadruped-placement/IQuadrupedPosePlanSample";
import type { QuadrupedPosePlanGoals } from "../quadruped-placement/QuadrupedPosePlanGoals";
import { prepareQuadrupedPose } from "../quadruped-placement/prepareQuadrupedPose";
import { ZERO } from "../world-axes/ZERO";
import type { IQuadrupedRestGoal } from "./IQuadrupedRestGoal";
import type { IQuadrupedRestPlacedPart } from "./IQuadrupedRestPlacedPart";
import { QUADRUPED_SKELETON_INDEX } from "./QUADRUPED_SKELETON_INDEX";
import { directionsQuadrupedRest } from "./directionsQuadrupedRest";
import { positiveQuadrupedRest } from "./positiveQuadrupedRest";
import { prepareProgressQuadrupedRest } from "./prepareProgressQuadrupedRest";
import { readQuadrupedJoints } from "./readQuadrupedJoints";
import { solveQuadrupedRestLimb } from "./solveQuadrupedRestLimb";
import { windowQuadrupedRest } from "./windowQuadrupedRest";

/** Plans a symmetric sternal-rest cycle at fixed foot footprints. */
export function planQuadrupedRestArchetype<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  params: AutoMovieArchetypeQuadrupedRestPlan.IParams,
): AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, Dimension> {
  const floorY: number = params.floorY;
  const lowering: number = positiveQuadrupedRest(
    params.loweringSeconds,
    "loweringSeconds",
  );
  const resting: number = params.restingSeconds;
  const rising: number = positiveQuadrupedRest(
    params.risingSeconds,
    "risingSeconds",
  );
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
    body: windowQuadrupedRest(params.windows.body),
    fore: windowQuadrupedRest(params.windows.fore),
    hind: windowQuadrupedRest(params.windows.hind),
  };
  const bodyProgress: (value: number) => number =
    prepareProgressQuadrupedRest(windows.body);
  const limbProgress: Record<"fore" | "hind", (value: number) => number> = {
    fore: prepareProgressQuadrupedRest(windows.fore),
    hind: prepareProgressQuadrupedRest(windows.hind),
  };
  const folded: Record<"fore" | "hind", readonly [number, number]> = {
    fore: directionsQuadrupedRest(params.folded.fore),
    hind: directionsQuadrupedRest(params.folded.hind),
  };
  const partCarriers: readonly (
    | AutoMovieArchetypeQuadrupedBody.Bone
    | undefined
  )[] = [...params.parts];
  const contactCarriers: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = [
    ...params.contacts,
  ];
  const prepared: IQuadrupedPosePlanPrepared<Id, Dimension> = prepareQuadrupedPose(
    animal,
    partCarriers,
    contactCarriers,
  );
  const neutral: readonly (IAutoMovieTransform | undefined)[] =
    prepared.read().frames;
  const neutralTailFrame: IAutoMovieTransform | undefined =
    neutral[QUADRUPED_SKELETON_INDEX.tail];
  if (neutralTailFrame === undefined)
    throw new RangeError("Rest requires the neutral tail frame");
  const neutralTail: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(neutralTailFrame.rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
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
  const source: ReturnType<typeof readQuadrupedJoints> =
    readQuadrupedJoints(animal);
  const parts: readonly IAutoMovieModelPart[] = animal.parts.map(
    (part: IAutoMovieModelPart): IAutoMovieModelPart => structuredClone(part),
  );
  const floors: readonly QuadrupedRestFloorPartFloor[] = preparePoseQuadrupedRestFloor(
    animal,
  );
  for (const [place, part] of animal.parts.entries())
    floor(place, part, part.transform);
  const trunk: IQuadrupedRestPlacedPart = bar("trunk");
  const trunkPlace: number = animal.parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === "trunk",
  );
  const sourceTrunk: IAutoMovieModelPart | undefined =
    animal.parts[trunkPlace];
  if (sourceTrunk === undefined)
    throw new RangeError("Rest requires actual trunk bar geometry");
  const tilt: (angleDeg: number) => IAutoMovieTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const restTurn: IAutoMovieTransform["rotation"] = tilt(pitch);
  // The barrel's cell binds its own geometry, which the clone above copied.
  const rotatedTrunk: IQuadrupedRestPlacedPart = {
    ...trunk,
    geometry: sourceTrunk.geometry,
    transform: AutoMovieArchetypeFrame.move(
      { rotation: restTurn, translation: ZERO },
      trunk.transform,
    ),
  };
  const lowRoot: number =
    floorY - floor(trunkPlace, rotatedTrunk, rotatedTrunk.transform);

  // The smallest sole correction preserves the reach of a source limb that
  // already stands straight; the remaining legs flex onto their own soles.
  // Raising every root by the largest correction could overextend that limb.
  const terminals: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRestPlacedPart>
  > = {
    leftFore: bar(AutoMovieArchetypeQuadrupedBody.BONES.leftFore[3]),
    rightFore: bar(AutoMovieArchetypeQuadrupedBody.BONES.rightFore[3]),
    leftHind: bar(AutoMovieArchetypeQuadrupedBody.BONES.leftHind[3]),
    rightHind: bar(AutoMovieArchetypeQuadrupedBody.BONES.rightHind[3]),
  };
  const highRoot: number =
    floorY -
    Math.max(
      ...AutoMovieArchetypeQuadrupedBody.LIMBS.map(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): number => {
          const terminal: IQuadrupedRestPlacedPart = terminals[limb];
          const place: number = animal.parts.findIndex(
            (part: IAutoMovieModelPart): boolean => part.id === terminal.id,
          );
          return floor(place, terminal, terminal.transform);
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
    ...neutral.flatMap(
      (frame: IAutoMovieTransform | undefined): number[] =>
        frame === undefined
          ? []
          : [AutoMovieEngineVector3.length(frame.translation)],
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

  /**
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

    /**
     * Solve one limb onto its own floor footprint.
     */
    function goal(limb: AutoMovieArchetypeQuadrupedBody.Limb): IQuadrupedRestGoal {
      const end: "fore" | "hind" = limb.endsWith("Fore") ? "fore" : "hind";
      const current: number = limbProgress[end](u);
      const points: readonly IAutoMovieVector3[] = source.limbs[limb];
      const [, , third, fourth, fifth] = points;
      if (third === undefined || fourth === undefined || fifth === undefined)
        throw new RangeError(`Rest requires five ${limb} joints`);
      function angle(
        from: IAutoMovieVector3,
        to: IAutoMovieVector3,
        rest: number,
      ): number {
        const vector: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          to,
          from,
        );
        const neutralAngle: number = Math.atan2(vector.z, -vector.y);
        const shortest: number = Math.atan2(
          Math.sin(neutralAngle - rest),
          Math.cos(neutralAngle - rest),
        );
        return rest + shortest * current;
      }
      const distal: [number, number] = [
        angle(third, fourth, folded[end][0]),
        angle(fourth, fifth, folded[end][1]),
      ];
      if (Math.cos(distal[1]) <= 0)
        throw new RangeError(`Rest requires a downward terminal ${limb} bar`);
      const shape: IAutoMovieModelPart["geometry"] = terminals[limb].geometry;
      if (
        shape.type !== "primitive" ||
        (shape.shape.type !== "cylinder" && shape.shape.type !== "capsule")
      )
        throw new RangeError(`Rest requires an actual terminal ${limb} bar`);
      const clearance: number =
        shape.shape.radius *
        (shape.shape.type === "capsule" ? 1 : Math.abs(Math.sin(distal[1])));
      const foot: IAutoMovieVector3 = {
        x: fifth.x,
        y: floorY + clearance,
        z: fifth.z,
      };
      const rootFrame: IAutoMovieTransform | undefined =
        placed[
          QUADRUPED_SKELETON_INDEX[
            AutoMovieArchetypeQuadrupedBody.BONES[limb][0]
          ]
        ];
      if (rootFrame === undefined)
        throw new RangeError(`Rest requires the placed ${limb} root`);
      return {
        foot,
        chain: solveQuadrupedRestLimb(
          points,
          rootFrame.translation,
          foot,
          distal,
          end === "fore" ? -1 : 1,
        ),
        terminal: AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(fifth, fourth),
        ),
      };
    }
    const goals: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRestGoal>> =
      {
        leftFore: goal("leftFore"),
        rightFore: goal("rightFore"),
        leftHind: goal("leftHind"),
        rightHind: goal("rightHind"),
      };
    const tail: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      tailBlend(body),
      neutralTail,
    );
    const axial: QuadrupedPosePlanGoals = {
      tail: { kind: "direction", direction: tail },
    };
    const samplePose: IQuadrupedPosePlanSample<Id, Dimension> =
      prepared.sample(
        {
          leftFore: goals.leftFore.chain,
          rightFore: goals.rightFore.chain,
          leftHind: goals.leftHind.chain,
          rightHind: goals.rightHind.chain,
        },
        root,
        axial,
      );
    const joints: readonly (
      | AutoMovieArchetypeQuadrupedRestPlan.Rotation
      | undefined
    )[] = samplePose.joints;
    const posed: AutoMovieArchetype<Id, Dimension> = samplePose.animal;
    const currentFrames: readonly (IAutoMovieTransform | undefined)[] =
      samplePose.frames;
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
      const frame: IAutoMovieTransform | undefined =
        currentFrames[
          QUADRUPED_SKELETON_INDEX[
            AutoMovieArchetypeQuadrupedBody.BONES[limb][3]
          ]
        ];
      if (frame === undefined)
        throw new RangeError(`Rest lost its posed terminal ${limb} bar`);
      const actual: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        frame.translation,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: goals[limb].terminal,
          z: 0,
        }),
      );
      const error: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(actual, goals[limb].foot),
      );
      if (error > roundoff)
        throw new RangeError(
          `Rest ${limb} misses its terminal goal by ${error} m`,
        );
    }
    let lowest: number = Infinity;
    let belly: number = Infinity;
    for (const [place, part] of posed.parts.entries()) {
      const clearance: number = floor(place, part, part.transform) - floorY;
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
          (limb: AutoMovieArchetypeQuadrupedBody.Limb) =>
            [limb, goals[limb].foot] as const,
        ),
      ),
      floorClearance: lowest,
      bellySupported: Math.abs(belly) <= roundoff,
      phase,
    };
  }

  /**
   * Read a part's lowest floor height by its place in the source parts.
   */
  function floor(
    place: number,
    part: IAutoMovieModelPart,
    transform: IAutoMovieTransform | null,
  ): number {
    const read: QuadrupedRestFloorPartFloor | undefined = floors[place];
    if (read === undefined)
      throw new RangeError(`Rest has no floor reader for ${part.id}`);
    return read(part, transform);
  }

  /**
   * Require the source's bar rather than rebuilding a species profile: the
   * barrel its producer published, or a round bar.
   */
  function bar(bone: AutoMovieArchetypeQuadrupedBody.Bone): IQuadrupedRestPlacedPart {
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
    return { ...part, transform: part.transform };
  }
}
