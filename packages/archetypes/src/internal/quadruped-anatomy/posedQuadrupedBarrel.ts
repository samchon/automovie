import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedRecord } from "../quadruped-placement/QuadrupedRecord";
import type { IQuadrupedBarrelAnimal } from "./IQuadrupedBarrelAnimal";
import type { IQuadrupedBarrelBar } from "./IQuadrupedBarrelBar";
import type { QuadrupedBarrelPart } from "./QuadrupedBarrelPart";

/**
 * A barrel as posed: its part's current frame and the section and axis its
 * producer published (`AutoMovieArchetypeQuadruped.IRecord`), which its cell
 * was generated from.
 *
 * @param animal A quadruped, at rest or posed.
 * @param id One of the barrel's parts.
 * @throws {AutoMovieArchetypeRefusal} When the animal is no quadruped's.
 * @throws {RangeError} When the animal has no transformed part of that id.
 */
export function posedQuadrupedBarrel(animal: IQuadrupedBarrelAnimal, id: QuadrupedBarrelPart): IQuadrupedBarrelBar {
  const barrel: AutoMovieArchetypeQuadrupedBody.IBarrelPart =
    QuadrupedRecord(animal).barrel[id];
  const part: IAutoMovieModelPart | undefined = animal.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  if (part?.transform === undefined || part.transform === null)
    throw new RangeError(`The quadruped has no transformed ${id}`);
  const half: number = barrel.length / 2;
  const frame: IAutoMovieTransform = part.transform;
  const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: half, z: 0 },
  );
  return {
    from: {
      x: frame.translation.x - offset.x,
      y: frame.translation.y - offset.y,
      z: frame.translation.z - offset.z,
    },
    to: {
      x: frame.translation.x + offset.x,
      y: frame.translation.y + offset.y,
      z: frame.translation.z + offset.z,
    },
    length: 2 * half,
    section: { ...barrel.section },
    frame: {
      translation: { ...frame.translation },
      rotation: { ...frame.rotation },
      scale: { ...frame.scale },
    },
  };
}
