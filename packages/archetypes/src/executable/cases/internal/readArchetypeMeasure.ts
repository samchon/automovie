import type {
  IAutoMovieError,
  IAutoMovieModelPublication,
  IAutoMovieResult,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import type { ArchetypePoint } from "../ArchetypePoint";
import type { ArchetypeReading } from "../ArchetypeReading";
import type { IArchetypeObservation } from "./IArchetypeObservation";
import { jointEnd } from "./jointEnd";
import { listPublishedParts } from "./listPublishedParts";
import { publishedParts } from "./publishedParts";

/**
 * Read one test observation at the requested joint coordinates.
 *
 * A read of a sound model must succeed. One of a faulty model gives its value
 * beside the model's findings, which the case checks.
 */
export function readArchetypeMeasure(
  { compiler, publication, reader, state, faulty, drawPath }: IArchetypeObservation,
  read: ArchetypeReading,
): number {
  const { model } = publication;
  const take = <Value>(
    result: IAutoMovieResult<Value, IAutoMovieError, Value | null>,
  ): Value =>
    faulty && result.value !== null
      ? result.value
      : requireArchetypeFixture(result);
  // A name that no part has goes on unchanged, so the reader reports it.
  const named = (parts: readonly string[]): readonly string[] =>
    parts.flatMap((part) => {
      const ids: string[] = listPublishedParts({ compiler, publication }, part);
      return ids.length > 0 ? ids : [part];
    });
  const point = (at: ArchetypePoint): ArchetypePoint =>
    "parts" in at && at.parts !== null ? { ...at, parts: named(at.parts) } : at;
  switch (read.type) {
    case "distance":
      return take(
        reader.read({ ...read, from: point(read.from), to: point(read.to), state }),
      ).metres;
    case "gap":
      return take(
        reader.read({ ...read, from: named(read.from), to: named(read.to), state }),
      ).metres;
    case "siteExtent":
      return take(reader.read({
        type: "siteExtent", state, site: read.site, along: read.along,
      }))[read.end];
    case "extent": {
      const { unit } = take(
        reader.read({ type: "direction", state, from: read.along }),
      );
      const { min, max } = take(reader.read({
        type: "extent",
        state,
        parts: read.parts === undefined ? null : named(read.parts),
        along: unit,
      }));
      return read.end === "min" ? min : read.end === "max" ? max : max - min;
    }
    case "angle":
      return take(reader.read({
        type: "direction", state, from: read.from, to: read.to,
      })).angleDegrees!;
    case "stop":
      return jointEnd(reader, read.joint, read.end);
    case "size": {
      if (read.of === "travel" || read.of === "reverse")
        return jointEnd(reader, read.site, read.of, true);
      const place = model.affordances.find(({ id }) => id === read.site);
      return measured(
        place?.[read.of] ?? surfaceSize(place?.surface, read.of),
        read.site + "." + read.of,
      );
    }
    case "travel":
      return measured(
        take(reader.read({ type: "state", state })).state[read.joint]?.[0],
        read.joint,
      );
    case "dimension": {
      const name = drawPath && !read.id.includes("/") && !Object.hasOwn(model.dimensions, read.id)
        ? drawPath + read.id : read.id;
      return measured(Object.hasOwn(model.dimensions, name) ? model.dimensions[name] : undefined, name);
    }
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
      return take(reader.read({
        ...read,
        from: point(read.from),
        to: point(read.to),
        ...(read.parts === undefined ? {} : { parts: named(read.parts) }),
        state,
      })).count;
    case "fragments":
      return take(reader.read({
        type: "broken", state,
        hit: { energy: read.energy, momentum: { x: 0, y: 0, z: 0 } },
      })).split?.fragments.length ?? 0;
  }
}

/** A size that the site of a part states by its surface alone: a line's length, a patch's sides. */
function surfaceSize(
  surface: IAutoMovieModelPublication["model"]["affordances"][number]["surface"],
  of: ArchetypeReading.ISize["of"],
): number | undefined {
  if (surface?.type === "line" && of === "length")
    return surface.points.reduce((length, { x, y, z }, k) => {
      const before = surface.points[k - 1];
      return before === undefined
        ? length
        : length + Math.hypot(x - before.x, y - before.y, z - before.z);
    }, 0);
  if (surface?.type === "patch" && (of === "width" || of === "depth")) {
    const along = surface.outline.map(({ x, z }) => (of === "width" ? x : z));
    return Math.max(...along) - Math.min(...along);
  }
  return undefined;
}

function measured(value: number | undefined, name: string): number {
  if (value === undefined) throw new Error("Missing measurement " + name);
  return value;
}
