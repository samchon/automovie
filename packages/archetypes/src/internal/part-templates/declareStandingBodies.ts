import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { IStandingBodies } from "./IStandingBodies";
import { asPartUse } from "./asPartUse";
import { layBody } from "./layBody";
import { placedPort } from "./placedPort";
import { statedCounts } from "./statedCounts";
import { travelVariants } from "./travelVariants";

/**
 * Join bodies that are stated where they stand into one assembly.
 *
 * Every body is a frame in the coordinates of the model, on which its solids are fixed. A
 * joint puts one and the same frame on both of its bodies, so no body turns out of its stated
 * stance by being joined. The model has a `base` port at its origin unless a body states
 * another one.
 */
export function declareStandingBodies(
  input: IStandingBodies,
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: A.ref(input.base, "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const frames = new Map<string, Record<string, IAutoMoviePartPort>>();
  const frame = (name: string): Record<string, IAutoMoviePartPort> => {
    let own = frames.get(name);
    if (own === undefined) {
      own = {};
      frames.set(name, own);
    }
    return own;
  };
  frame(input.base)["base"] = placedPort({ accepts: "both" });

  // Build each connection and both its ports together. Keep the body solids first in the result.
  const connections: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const variants: IAutoMoviePartAssembly.IVariant[] = [];
  for (const [key, joint] of Object.entries(input.joints ?? {})) {
    const { parent, child, at, turn } = joint;
    const port = `joint/${key}`;
    frame(parent)[port] = placedPort({ at, turn });
    frame(child)[port] = placedPort({ at, turn, accepts: "base" });
    const axis: IAutoMoviePartAxis = {
      type: joint.type,
      from: A.ref(parent, port),
      to: A.ref(child, port),
      range: joint.range,
      ...(joint.home !== undefined ? { home: joint.home } : {}),
      ...(joint.drive !== undefined ? { drive: joint.drive } : {}),
    };
    if (joint.travel === undefined) connections[key] = axis;
    else variants.push(...travelVariants(key, axis, joint.travel));
    controls[key] = { joint: key };
  }
  const mounted: Record<string, IAutoMoviePartUse> = {};
  for (const [key, mount] of Object.entries(input.mounts ?? {})) {
    const { body } = mount;
    const port = `mount/${key}`;
    frame(body)[port] = placedPort(mount);
    mounted[key] = asPartUse(mount.part);
    connections[key] = A.fixed(A.ref(body, port), A.ref(key, mount.port ?? "base"));
  }
  const webs = input.webs === undefined ? undefined : Object.fromEntries(
    Object.entries(input.webs).map(([name, { lines, ...web }]) => [
      name,
      {
        ...web,
        lines: lines.map((line) => line.map(({ on, at }) => {
          // All points of the web on one body use its original frame.
          frame(on)["web"] ??= placedPort({});
          return { at: A.ref(on, "web"), offset: at };
        })),
      },
    ]),
  );
  for (const [name, body] of Object.entries(input.bodies)) {
    const laid = layBody(name, body, frames.get(name) ?? {});
    Object.assign(uses, laid.uses);
    Object.assign(joins, laid.joins);
    Object.assign(ports, laid.ports);
    Object.assign(sites, laid.sites);
  }
  Object.assign(uses, mounted);
  Object.assign(joins, connections);

  const assembly: IAutoMoviePartAssembly = A.assemble({
    base: input.base,
    uses,
    joins,
    ports: { ...ports, ...input.exports?.ports },
    sites: { ...sites, ...input.exports?.sites },
    controls: { ...controls, ...input.exports?.controls },
    ...(input.exports?.bands !== undefined ? { bands: input.exports.bands } : {}),
    ...(webs === undefined ? {} : { webs }),
    ...(variants.length === 0 ? {} : { variants }),
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
  });
  return input.counts === undefined
    ? assembly
    : statedCounts(assembly, input.base, input.counts);
}
