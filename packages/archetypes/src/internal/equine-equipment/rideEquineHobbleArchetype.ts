import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { idsAnnularFitting } from "./idsAnnularFitting";
import { AutoMovieArchetypeEquineHobble } from "../../animals/AutoMovieArchetypeEquineHobble";

/** The hobble's ride on an equid's ride. */
export function rideEquineHobbleArchetype<Id extends string, D extends string>(
  hobble: AutoMovieArchetype<never, never>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
): AutoMovieArchetypeRide.IRide<never, never> {
  const left: ReadonlySet<string> = new Set(idsAnnularFitting("leftCuff"));
  const right: ReadonlySet<string> = new Set(idsAnnularFitting("rightCuff"));
  function at(seconds: number): AutoMovieArchetypeRide.ISample<never, never> {
    const horse: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(seconds);
    const leftCuff: IAutoMovieTransform = cuff(horse, "leftFore");
    const rightCuff: IAutoMovieTransform = cuff(horse, "rightFore");
    const parts: IAutoMovieModelPart[] = hobble.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => {
        const transform: IAutoMovieTransform | undefined = left.has(part.id)
          ? leftCuff
          : right.has(part.id)
            ? rightCuff
            : undefined;
        return transform === undefined ? part : { ...part, transform };
      },
    );
    return {
      archetype: hobble.reposed(parts),
      placement: AutoMovieArchetypeFrame.copy(WORLD),
      trajectory: horse.trajectory,
    };
  }
  return {
    plan: ride.plan,
    duration: ride.duration,
    instants: ride.instants,
    at,
    frame: (): IAutoMovieTransform => AutoMovieArchetypeFrame.copy(WORLD),
  };
}

/**
   * A cuff's world frame on a fore cannon of a sample.
   */
function cuff<Id extends string, D extends string>(
  sample: AutoMovieArchetypeRide.ISample<Id, D>,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
): IAutoMovieTransform {
  const cannon: IAutoMovieModelPart = sample.archetype.parts.find(
    (part: IAutoMovieModelPart): boolean =>
      part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][2],
  )!;
  const frame: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    sample.placement,
    cannon.transform!,
  );
  if (
    cannon.geometry.type !== "primitive" ||
    (cannon.geometry.shape.type !== "capsule" &&
      cannon.geometry.shape.type !== "cylinder")
  )
    throw new Error(
      `equine part ${cannon.id} is not a capsule or cylinder bar`,
    );
  const length: number = cannon.geometry.shape.height;
  const down: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  return {
    translation: AutoMovieEngineVector3.addScaled(
      frame.translation,
      down,
      length / 2 - AutoMovieArchetypeEquineHobble.ABOVE,
    ),
    rotation: frame.rotation,
    scale: AutoMovieArchetypeFrame.copy(WORLD).scale,
  };
}

/**
 * The pose's frame: the hobble is posed in world coordinates.
 */
const WORLD: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
  x: 0,
  y: 0,
  z: 0,
});
