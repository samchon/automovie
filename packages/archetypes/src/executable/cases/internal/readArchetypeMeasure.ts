import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { ArchetypeReading } from "../ArchetypeReading";
import type { IArchetypeObservation } from "./IArchetypeObservation";
import { publishedParts } from "./publishedParts";

/**
 * Read one test observation at the requested joint coordinates.
 *
 * A read of a sound model must succeed. One of a faulty model gives its value
 * beside the model's findings, which the case checks.
 */
export function readArchetypeMeasure(
  { compiler, publication, reader, state, faulty }: IArchetypeObservation,
  read: ArchetypeReading,
): number {
  const { model } = publication;
  const take = <Value>(
    result: IAutoMovieResult<Value, IAutoMovieError, Value | null>,
  ): Value =>
    faulty && result.value !== null
      ? result.value
      : requireArchetypeFixture(result);
  switch (read.type) {
    case "distance":
      return take(reader.read({ ...read, state })).metres;
    case "gap":
      return take(reader.read({ ...read, state })).metres;
    case "siteExtent":
      return take(reader.read({
        type: "siteExtent", state, site: read.site, along: read.along,
      }))[read.end];
    case "extent": {
      const { unit } = take(
        reader.read({ type: "direction", state, from: read.along }),
      );
      const { min, max } = take(reader.read({
        type: "extent", state, parts: read.parts ?? null, along: unit,
      }));
      return read.end === "min" ? min : read.end === "max" ? max : max - min;
    }
    case "angle":
      return take(reader.read({
        type: "direction", state, from: read.from, to: read.to,
      })).angleDegrees!;
    case "size":
      return measured(
        model.affordances.find(({ id }) => id === read.site)?.[read.of],
        read.site + "." + read.of,
      );
    case "travel":
      return measured(
        take(reader.read({ type: "state", state })).state[read.joint]?.[0],
        read.joint,
      );
    case "dimension":
      return measured(model.dimensions[read.id], read.id);
    case "mass":
      return read.parts === undefined
        ? measured(model.properties?.mass, "mass")
        : read.parts
            .flatMap((part) => publishedParts({ compiler, publication }, part))
            .reduce((sum, id) => sum + measured(model.masses[id], id), 0);
    case "moment": {
      const { unit } = take(
        reader.read({ type: "direction", state, from: read.along }),
      );
      return take(compiler.model.product(publication, {
        type: "moment",
        point: { x: 0, y: 0, z: 0, ...read.through.at },
        direction: unit,
      }));
    }
    case "crossings":
      return take(reader.read({ ...read, state })).count;
    case "fragments":
      return take(reader.read({
        type: "broken", state,
        hit: { energy: read.energy, momentum: { x: 0, y: 0, z: 0 } },
      })).split?.fragments.length ?? 0;
  }
}

function measured(value: number | undefined, name: string): number {
  if (value === undefined) throw new Error("Missing measurement " + name);
  return value;
}
