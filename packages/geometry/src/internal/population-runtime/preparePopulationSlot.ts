import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationMembers,
  IAutoMoviePopulationSlot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { preparePopulationHeading } from "../population-formation/preparePopulationHeading";
import { UP } from "../vectors/vector3/UP";
import { instanceAddress } from "./instanceAddress";
import { prepareSeededInstanceRotation } from "./prepareSeededInstanceRotation";
import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";
import { stableInterpolate } from "./stableInterpolate";
import { statedPopulationMember } from "./statedPopulationMember";

/**
 * Prepare the reader that regenerates each member of a population. What the
 * layout states of a member goes before what its seed draws.
 */
export function preparePopulationSlot(
  population: IAutoMoviePopulationMembers,
  position: (slot: number) => IAutoMovieVector3 =
    AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(
      population,
    ),
): (slot: number) => IAutoMoviePopulationSlot {
  const { id, seed, facingDeg, variation } = population;
  const actors: ReadonlyMap<number, string> = new Map(
    (population.heroes ?? []).map(({ slot, actor }): [number, string] => [
      slot,
      actor,
    ]),
  );
  const stand = AutoMovieGeometryPopulationFormation.prepareFormationSlotRotation(
    population,
  );
  const heading = preparePopulationHeading(population);
  const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle(UP);
  const turn = prepareSeededInstanceRotation(population);
  const prototypeOf = prepareSelectInstancePrototype(population);
  return (slot: number): IAutoMoviePopulationSlot => {
    // It refuses a slot that the population does not have.
    const at: IAutoMovieVector3 = position(slot);
    const stated: IAutoMovieExplicitInstanceTransform | undefined =
      statedPopulationMember(population, slot);
    function draw(from: number, to: number, ...salt: number[]): number {
      return stableInterpolate(from, to, seededValue(seed, slot, ...salt));
    }
    const { palette: swatches, scale3: axes } = variation;
    const palette: string | undefined =
      stated?.palette ??
      swatches[
        Math.min(
          swatches.length - 1,
          Math.floor(seededValue(seed, slot, 0x70616c65) * swatches.length),
        )
      ];
    if (palette === undefined)
      throw new RangeError(
        `Population "${id}" slot ${slot} has an empty palette.`,
      );
    const scale: number = draw(
      variation.scale.min,
      variation.scale.max,
      0x7363616c,
    );
    const prototype = prototypeOf(slot, stated?.prototype);
    const rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(
        heading === null
          ? stand(at)
          : AutoMovieGeometryQuaternion.multiply(stand(at), yaw(heading(slot))),
        stated?.rotation ?? turn(slot),
      ),
    );
    const actor: string | null = actors.get(slot) ?? null;
    return {
      slot,
      node: actor ?? instanceAddress(population, slot),
      actor,
      model: prototype.model,
      prototype: prototype.id,
      position: at,
      facingDeg,
      rotation,
      scale,
      scale3:
        stated?.scale ??
        (axes === undefined
          ? { x: scale, y: scale, z: scale }
          : {
              x: draw(axes.min.x, axes.max.x, 0x73637878),
              y: draw(axes.min.y, axes.max.y, 0x73637979),
              z: draw(axes.min.z, axes.max.z, 0x73637a7a),
            }),
      visible:
        stated?.visible ??
        (variation.visibleProbability === undefined ||
          seededValue(seed, slot, 0x76697369) < variation.visibleProbability),
      palette,
      traits: {
        ...Object.fromEntries(
          variation.traits.map(({ name, min, max }, index): [string, number] => [
            name,
            draw(min, max, index, 0x74726169),
          ]),
        ),
        ...stated?.traits,
      },
      motionPhase: seededValue(seed, slot, 0x70686173) * (variation.phase ?? 1),
    };
  };
}
