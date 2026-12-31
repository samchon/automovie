import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationMembers,
  IAutoMoviePopulationSlot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IFormationRest } from "../population-formation/IFormationRest";
import { assertFormationSlot } from "../population-formation/assertFormationSlot";
import { createPreparedLayouts } from "../population-formation/createPreparedLayouts";
import { prepareFormationPlacement } from "../population-formation/prepareFormationPlacement";
import { instanceAddress } from "./instanceAddress";
import { prepareInstanceTransform } from "./prepareInstanceTransform";
import { preparePopulationTerrain } from "./preparePopulationTerrain";
import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";
import { replacesWholeShot } from "./replacesWholeShot";
import { stableInterpolate } from "./stableInterpolate";
import { statedPopulationMember } from "./statedPopulationMember";

/**
 * Prepare the reader that regenerates each member of a population. What the
 * layout states of a member goes before what its seed draws.
 */
export function preparePopulationSlot(
  population: IAutoMoviePopulationMembers,
  position?: (slot: number) => IAutoMovieVector3,
): (slot: number) => IAutoMoviePopulationSlot {
  const { id, seed, facingDeg, variation } = population;
  // The slot of a timed hero is a member of the crowd outside its interval.
  const actors: ReadonlyMap<number, string> = new Map(
    (population.heroes ?? [])
      .filter(replacesWholeShot)
      .map(({ slot, actor }): [number, string] => [slot, actor]),
  );
  // The motion reader already owns this population's paths and terrain.
  // A caller-supplied position, in contrast, is already raised.
  const rest: IFormationRest | undefined = position;
  const shared = rest?.standing?.(population);
  const prepared = shared?.layouts ?? createPreparedLayouts(population);
  const place = shared?.position ?? position ?? prepareFormationPlacement(
    population,
    prepared.frame!.world,
    prepared,
  );
  const ground = shared?.terrain ??
    preparePopulationTerrain(population, position === undefined, true);
  const transform = prepareInstanceTransform(population, prepared);
  const prototypeOf = prepareSelectInstancePrototype(population);
  return (slot: number): IAutoMoviePopulationSlot => {
    if (position !== undefined && shared === undefined) assertFormationSlot(population, slot);
    const at: IAutoMovieVector3 = place(slot);
    const stated: IAutoMovieExplicitInstanceTransform | undefined =
      statedPopulationMember(population, slot);
    function draw(from: number, to: number, ...salt: number[]): number {
      return stableInterpolate(from, to, seededValue(seed, slot, ...salt));
    }
    const { palette: swatches } = variation;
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
    const normal: IAutoMovieVector3 | null = ground(at, true);
    shared?.hold(slot, normal);
    const { rotation, scale3 } = transform(slot, normal, stated, scale);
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
      scale3,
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
