import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import type { IQuadrupedLimbPrepared } from "../quadruped-anatomy/IQuadrupedLimbPrepared";
import { prepareQuadrupedLimb as quadrupedLimbPrepare } from "../quadruped-anatomy/prepareQuadrupedLimb";
import type { QuadrupedRestFloorPartFloor } from "../quadruped-footing/QuadrupedRestFloorPartFloor";
import { preparePoseQuadrupedRestFloor } from "../quadruped-footing/preparePoseQuadrupedRestFloor";

import type { IEquineBodyPosePrepared } from "./IEquineBodyPosePrepared";
import type { EquineBodyPoseLimb } from "./EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "./IEquineBodyPoseGoal";

/**
 * Prepare an equid's rest data.
 * Parameter animal: The equid at rest, as its producer built it.
 * Returns: The prepared solver.
 * For a model missing a rig bar.
 */
export function prepareEquineBodyPose<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
): IEquineBodyPosePrepared<Id, D> {
  const rest: readonly (IAutoMovieTransform | undefined)[] =
    AutoMovieEngineKinematics.prepareArticulatedRig(
      AutoMovieArchetypeQuadrupedSkeleton.prepareOf(animal)(animal),
    )
      .demand()
      .read();
  function read(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): readonly IAutoMovieVector3[] {
    const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb];
    const last: IAutoMovieTransform = rest[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bones[3]!]]!;
    // The terminal bar, found where the limb's chain enters.
    const bar: IAutoMovieModelPart | undefined = animal.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === bones[3],
    );
    const length: number | undefined =
      bar?.geometry.type === "primitive" &&
      (bar.geometry.shape.type === "capsule" ||
        bar.geometry.shape.type === "cylinder")
        ? bar.geometry.shape.height
        : undefined;
    if (length === undefined)
      throw new Error(
        `equine part ${bones[3]} is not a capsule or cylinder bar`,
      );
    return [
      ...bones.map(
        (bone: AutoMovieArchetypeQuadrupedBody.Bone): IAutoMovieVector3 =>
          rest[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!.translation,
      ),
      AutoMovieEngineVector3.add(
        last.translation,
        AutoMovieEngineQuaternion.rotateVector(last.rotation, {
          x: 0,
          y: length,
          z: 0,
        }),
      ),
    ];
  }
  const chains: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  > = {
    leftFore: read("leftFore"),
    rightFore: read("rightFore"),
    leftHind: read("leftHind"),
    rightHind: read("rightHind"),
  };
  const solvers: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedLimbPrepared>
  > = {
    leftFore: quadrupedLimbPrepare(chains.leftFore, true),
    rightFore: quadrupedLimbPrepare(chains.rightFore, true),
    leftHind: quadrupedLimbPrepare(chains.leftHind, false),
    rightHind: quadrupedLimbPrepare(chains.rightHind, false),
  };
  const carriers: ReturnType<typeof ofQuadrupedCarriage> =
    ofQuadrupedCarriage(animal, AutoMovieArchetypeQuadruped.species(animal));
  // Each part's floor reader, at the part's place; every posed model keeps the parts in order.
  const floors: readonly QuadrupedRestFloorPartFloor[] = preparePoseQuadrupedRestFloor(
    animal,
  );

  function chain(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    trunk: AutoMovieArchetypeFrame.IMotion,
    state: EquineBodyPoseLimb,
  ): readonly IAutoMovieVector3[] {
    const source: readonly IAutoMovieVector3[] = chains[limb];
    if (state.kind === "folded") return fold(state.chain, state.turns);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      trunk.rotation,
    );
    return solvers[limb]
      .oriented(
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          state.direction ??
            AutoMovieEngineVector3.subtract(source[4]!, source[3]!),
        ),
        true,
      )
      .solve(
        source[0]!,
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(state.anchor, trunk.translation),
        ),
        state.fold,
      );
  }
  function terminal(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): IAutoMovieModelPart {
    return animal.parts.find(
      (part: IAutoMovieModelPart): boolean =>
        part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
    )!;
  }
  const soles: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieModelPart>
  > = {
    leftFore: terminal("leftFore"),
    rightFore: terminal("rightFore"),
    leftHind: terminal("leftHind"),
    rightHind: terminal("rightHind"),
  };
  return {
    chains,
    centre: animal.properties.centerOfMass,
    trunk: rest[AutoMovieArchetypeQuadrupedSkeleton.INDEX.trunk]!,
    chain,
    sole: (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
      direction: IAutoMovieVector3,
    ): number => {
      const geometry: IAutoMovieModelPart["geometry"] = soles[limb].geometry;
      if (
        geometry.type !== "primitive" ||
        (geometry.shape.type !== "capsule" &&
          geometry.shape.type !== "cylinder")
      )
        throw new RangeError(`The ${limb}'s terminal part is not a bar`);
      const unit: IAutoMovieVector3 =
        AutoMovieEngineVector3.normalize(direction);
      return geometry.shape.type === "capsule"
        ? geometry.shape.radius
        : geometry.shape.radius * Math.hypot(unit.x, unit.z);
    },
    solve: (
      goal: IEquineBodyPoseGoal,
      placement: IAutoMovieTransform,
    ): AutoMovieArchetype<Id, D> => {
      const posed: IAutoMovieTransform[] = rest.map(
        (frame: IAutoMovieTransform | undefined): IAutoMovieTransform =>
          AutoMovieArchetypeFrame.move(goal.trunk, frame!),
      );

      // The tail turns about its dock on the trunk's lateral axis.
      if (goal.tail !== undefined && goal.tail !== 0) {
        const tail: IAutoMovieTransform = posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail]!;
        const turn: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle(
            AutoMovieEngineQuaternion.rotateVector(goal.trunk.rotation, {
              x: 1,
              y: 0,
              z: 0,
            }),
          )(goal.tail);
        posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX.tail] = AutoMovieArchetypeFrame.move(
          {
            rotation: turn,
            translation: AutoMovieEngineVector3.subtract(
              tail.translation,
              AutoMovieEngineQuaternion.rotateVector(turn, tail.translation),
            ),
          },
          tail,
        );
      }
      for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
        const source: readonly IAutoMovieVector3[] = chains[limb];
        const solved: readonly IAutoMovieVector3[] = chain(
          limb,
          goal.trunk,
          goal.limbs[limb],
        );
        AutoMovieArchetypeQuadrupedBody.BONES[limb].forEach(
          (bone: AutoMovieArchetypeQuadrupedBody.Bone, k: number): void => {
            const frame: IAutoMovieTransform = rest[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]]!;
            const turn: IAutoMovieQuaternion =
              AutoMovieEngineMath.rotationBetween(
                AutoMovieEngineVector3.subtract(source[k + 1]!, source[k]!),
                AutoMovieEngineVector3.subtract(solved[k + 1]!, solved[k]!),
              );
            posed[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = AutoMovieArchetypeFrame.move(
              goal.trunk,
              {
                ...frame,
                translation: { ...solved[k]! },
                rotation: AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(turn, frame.rotation),
                ),
              },
            );
          },
        );
      }
      const model: AutoMovieArchetype<Id, D> =
        AutoMovieArchetypeQuadrupedSkeleton.apply(
          animal,
          rest,
          posed,
          carriers.parts,
          carriers.contacts,
        );
      for (const [place, part] of model.parts.entries()) {
        if (part.transform === null) continue;
        const lowest: number = floors[place]!(
          part,
          AutoMovieArchetypeFrame.compose(placement, part.transform),
        );
        if (lowest < -1e-9)
          throw new RangeError(
            `The ${part.id} reaches ${-lowest} m under the floor in this pose`,
          );
      }
      return model;
    },
  };
}

/**
 * Turn each joint of a chain about the lateral axis, carrying everything
 * below it.
 */
function fold(
  chain: readonly IAutoMovieVector3[],
  turns: readonly [number, number, number, number],
): readonly IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = chain.map(
    (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p }),
  );
  turns.forEach((degrees: number, k: number): void => {
    if (degrees === 0) return;
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees);
    const joint: IAutoMovieVector3 = points[k]!;
    for (let j: number = k + 1; j < points.length; j++)
      points[j] = AutoMovieEngineVector3.add(
        joint,
        AutoMovieEngineQuaternion.rotateVector(
          rotation,
          AutoMovieEngineVector3.subtract(points[j]!, joint),
        ),
      );
  });
  return points;
}
