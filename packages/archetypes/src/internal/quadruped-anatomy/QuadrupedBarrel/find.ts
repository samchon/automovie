import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedRecord } from "../../quadruped-placement/QuadrupedRecord";

import type { IAnimal } from "./IAnimal";
import type { IBar } from "./IBar";
import { posed } from "./posed";
import type { Part } from "./Part";

/**
 * A part's barrel as posed, when the producer published that part as one of
 * its barrel's (`AutoMovieArchetypeQuadruped.IRecord.barrel`).
 *
 * @param animal A quadruped, at rest or posed.
 * @param id Any part's id.
 * @returns The barrel, or undefined for a part the record publishes no barrel
 *   of.
 * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
 * @throws {RangeError} When the barrel's part is not transformed.
 */
export function find(animal: IAnimal, id: string): IBar | undefined {
  const barrel: AutoMovieArchetypeQuadrupedBody.IBarrel =
    QuadrupedRecord(animal).barrel;
  return published(barrel, id) ? posed(animal, id) : undefined;
}

/*
 * Whether the record publishes a barrel of the part.
 */
function published(
  barrel: AutoMovieArchetypeQuadrupedBody.IBarrel,
  id: string,
): id is Part {
  return Object.hasOwn(barrel, id);
}
