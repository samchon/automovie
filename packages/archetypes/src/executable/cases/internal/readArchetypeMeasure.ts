import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { ArchetypeReading } from "../ArchetypeReading";

export interface IArchetypeObservation {
  readonly compiler: AutoMovieCompiler;
  readonly publication: IAutoMovieModelPublication;
  readonly reader: IAutoMovieModelReader;
  readonly state: IAutoMovieModelReader.IState;
}

/** Read one test observation at the requested joint coordinates. */
export function readArchetypeMeasure(
  { compiler, publication, reader, state }: IArchetypeObservation,
  read: ArchetypeReading,
): number {
  const { model } = publication;
  switch (read.type) {
    case "distance":
      return requireArchetypeFixture(reader.read({ ...read, state })).metres;
    case "gap":
      return requireArchetypeFixture(reader.read({ ...read, state })).metres;
    case "siteExtent":
      return requireArchetypeFixture(reader.read({
        type: "siteExtent", state, site: read.site, along: read.along,
      }))[read.end];
    case "extent": {
      const { unit } = requireArchetypeFixture(
        reader.read({ type: "direction", state, from: read.along }),
      );
      const { min, max } = requireArchetypeFixture(reader.read({
        type: "extent", state, parts: read.parts ?? null, along: unit,
      }));
      return read.end === "min" ? min : read.end === "max" ? max : max - min;
    }
    case "angle":
      return requireArchetypeFixture(reader.read({
        type: "direction", state, from: read.from, to: read.to,
      })).angleDegrees!;
    case "size":
      return measured(
        model.affordances.find(({ id }) => id === read.site)?.[read.of],
        read.site + "." + read.of,
      );
    case "travel":
      return measured(
        requireArchetypeFixture(reader.read({ type: "state", state })).state[read.joint]?.[0],
        read.joint,
      );
    case "dimension":
      return measured(model.dimensions[read.id], read.id);
    case "mass":
      return read.parts === undefined
        ? measured(model.properties?.mass, "mass")
        : read.parts.reduce((sum, id) => sum + measured(model.masses[id], id), 0);
    case "moment": {
      const { unit } = requireArchetypeFixture(
        reader.read({ type: "direction", state, from: read.along }),
      );
      return requireArchetypeFixture(compiler.model.product(publication, {
        type: "moment",
        point: { x: 0, y: 0, z: 0, ...read.through.at },
        direction: unit,
      }));
    }
    case "crossings":
      return requireArchetypeFixture(reader.read({ ...read, state })).count;
    case "fragments":
      return requireArchetypeFixture(reader.read({
        type: "broken", state,
        hit: { energy: read.energy, momentum: { x: 0, y: 0, z: 0 } },
      })).split?.fragments.length ?? 0;
  }
}

function measured(value: number | undefined, name: string): number {
  if (value === undefined) throw new Error("Missing measurement " + name);
  return value;
}
