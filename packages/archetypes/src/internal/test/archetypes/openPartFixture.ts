import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerReference,
  IAutoMoviePart,
  IAutoMoviePartPose,
  IAutoMoviePartReader,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";

import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { asPartUse } from "../../part-templates/asPartUse";
import type { IPartFixture } from "./IPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Register parts in one session and read them by name. Close it when done. */
export function openPartFixture(
  parts: Readonly<Record<string, IAutoMoviePart | IAutoMoviePartUse>>,
): IPartFixture {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({ brands: types });
  const reference = (id: string): IAutoMovieCompilerReference<"part-model"> => ({
    type: "reference",
    target: "part-model",
    id,
  });
  // A reader keeps the revision it was prepared at, so each pose takes a new one.
  const pose = (
    id: string,
    port: string,
    values: Readonly<Record<string, number>>,
    from?: Readonly<Record<string, number>>,
  ): IAutoMoviePartPose => {
    const reader: IAutoMoviePartReader = requireArchetypeFixture(
      compiler.parts.prepare(id, {
        ports: [port],
        controls: Object.keys({ ...from, ...values }),
      }),
    );
    try {
      return requireArchetypeFixture(reader.pose(values, from));
    } finally {
      reader.close();
    }
  };
  try {
    requireArchetypeFixture(
      compiler.parts.replace(
        Object.entries(parts).map(([id, part]) => AutoMovieArchetypePart.model(id, asPartUse(part))),
      ),
    );
  } catch (error) {
    compiler.close();
    throw error;
  }
  return {
    compiler,
    port: (id, port, values = {}, from) => {
      const { xyz, xyzw } = pose(id, port, values, from).ports[port]!;
      const [x, y, z, w] = xyzw;
      return {
        at: xyz,
        out: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
        along: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
      };
    },
    extent: (id) => {
      const extent = requireArchetypeFixture(
        compiler.model.product(reference(id), { type: "restExtent" }),
      );
      assert.ok(extent !== null, `${id} draws nothing`);
      return extent;
    },
    weigh: (id) => {
      const body = requireArchetypeFixture(
        compiler.model.product(reference(id), { type: "properties" }),
      );
      assert.ok(body !== null, `${id} has no mass`);
      const { x, y, z } = body.centerOfMass;
      return { mass: body.mass, centre: [x, y, z] };
    },
    sites: (id) =>
      requireArchetypeFixture(
        compiler.model.product(reference(id), { type: "affordances" }),
      ).map((site) => site.id),
    close: () => compiler.close(),
  };
}
