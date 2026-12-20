import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  IAutoMovieMeshPiece,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFracture } from "../../../models/core/AutoMovieArchetypeFracture";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { ArchetypeReading } from "../ArchetypeReading";
import { meshArchetypePart } from "./meshArchetypePart";
import { readArchetypeDirection } from "./readArchetypeDirection";
import { readArchetypePoint } from "./readArchetypePoint";
import { selectArchetypeParts } from "./selectArchetypeParts";
import { spanArchetypeParts } from "./spanArchetypeParts";

/**
 * Take one measurement of a finished model.
 *
 * @throws {Error} For a part, joint, site or dimension the model lacks.
 */
export function readArchetypeMeasure(
  model: AutoMovieArchetype,
  read: ArchetypeReading,
): number {
  switch (read.type) {
    case "distance": {
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        readArchetypePoint(model, read.to),
        readArchetypePoint(model, read.from),
      );
      return read.along === undefined
        ? AutoMovieGeometryVector3.length(way)
        : AutoMovieGeometryVector3.dot(
            way,
            readArchetypeDirection(model, read.along),
          );
    }
    case "gap":
      return measureGap(model, read);
    case "extent": {
      const [low, high]: readonly [number, number] = spanArchetypeParts(
        model,
        read.parts ?? null,
        readArchetypeDirection(model, read.along),
      );
      return high - low;
    }
    case "angle":
      return (
        (AutoMovieGeometryVector3.angleBetween(
          readArchetypeDirection(model, read.from),
          readArchetypeDirection(model, read.to),
        ) *
          180) /
        Math.PI
      );
    case "size":
      return require(
        model.affordance(read.site)[read.of],
        `"${read.site}" states no ${read.of}`,
      );
    case "travel":
      return requireArchetypeFixture(model.travel(read.joint));
    case "dimension":
      return require(
        model.dimensions[read.id],
        `this variant has no dimension "${read.id}"`,
      );
    case "mass":
      return read.parts === undefined
        ? model.properties.mass
        : selectArchetypeParts(model, read.parts).reduce(
            (sum: number, part: IAutoMovieModelPart): number =>
              sum + model.masses[part.id]!,
            0,
          );
    case "moment":
      return requireArchetypeFixture(
        model.moment(
          readArchetypePoint(model, read.through),
          readArchetypeDirection(model, read.along),
        ),
      );
    case "crossings":
      return countCrossings(model, read);
    case "rims":
      return AutoMovieCoreGeometry.measureMeshPieces(
        meshArchetypePart(selectArchetypeParts(model, [read.part])[0]!),
      ).reduce(
        (sum: number, piece: IAutoMovieMeshPiece): number =>
          sum + piece.boundaryLoops,
        0,
      );
    case "fragments": {
      const pieces: AutoMovieArchetypeFracture.IPieces<string, string> | null =
        requireArchetypeFixture(
          model.broken({
            energy: read.energy,
            momentum: AutoMovieGeometryVector3.create(),
          }),
        );
      return pieces === null ? 0 : pieces.fragments.length;
    }
    default:
      read satisfies never;
      throw new Error("unknown reading");
  }
}

function measureGap(
  model: AutoMovieArchetype,
  { from, to }: ArchetypeReading.IGap,
): number {
  const identity: IAutoMovieTransform = AutoMovieGeometryTransform.identity();
  const origin: IAutoMovieRigidTransform = {
    position: identity.translation,
    rotation: identity.rotation,
  };
  const shapes: IAutoMoviePhysicalShape[] = model.shapes();
  function solids(ids: readonly string[]): IAutoMoviePhysicalShape[] {
    return selectArchetypeParts(model, ids).flatMap(
      ({ id }: IAutoMovieModelPart): IAutoMoviePhysicalShape[] => {
        const own: IAutoMoviePhysicalShape[] = shapes.filter(
          (shape: IAutoMoviePhysicalShape): boolean => shape.id === id,
        );
        if (own.length === 0)
          throw new Error(`"${id}" is drawn only, so it has no solid to clear`);
        return own;
      },
    );
  }
  const others: IAutoMoviePhysicalShape[] = solids(to);
  let least: number = Infinity;
  for (const one of solids(from))
    for (const other of others)
      least = AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(one, other)(
        origin,
        origin,
        least,
      );
  return least;
}

function countCrossings(
  model: AutoMovieArchetype,
  read: ArchetypeReading.ICrossings,
): number {
  const from: IAutoMovieVector3 = readArchetypePoint(model, read.from);
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    readArchetypePoint(model, read.to),
    from,
  );
  const length: number = AutoMovieGeometryVector3.length(way);
  if (!(length > 0)) throw new Error("the segment's two ends coincide");
  let count: number = 0;
  for (const part of selectArchetypeParts(model, read.parts ?? null))
    count += AutoMovieCoreGeometry.createMeshRayCaster(
      meshArchetypePart(part),
    ).allHits(
      AutoMovieGeometryVector3.toTuple(from),
      AutoMovieGeometryVector3.toTuple(way),
      length,
    ).length;
  return count;
}

function require(value: number | undefined, reason: string): number {
  if (value === undefined) throw new Error(reason);
  return value;
}
