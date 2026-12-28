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

  for (const [name, body] of Object.entries(input.bodies)) {
    const own: Record<string, IAutoMoviePartPort> = {};
    if (name === input.base) own["base"] = placedPort({ accepts: "both" });
    for (const [key, { at, turn, parent, child }] of Object.entries(input.joints ?? {})) {
      if (parent === name) own[`joint/${key}`] = placedPort({ at, turn });
      if (child === name)
        own[`joint/${key}`] = placedPort({ at, turn, accepts: "base" });
    }
    for (const [key, mount] of Object.entries(input.mounts ?? {}))
      if (mount.body === name) own[`mount/${key}`] = placedPort(mount);
    // A surface tells each of its places from the model's own axes, which the body stands in.
    if (Object.values(input.webs ?? {}).some(({ lines }) => lines.flat().some(({ on }) => on === name)))
      own["web"] = placedPort({});
    const laid = layBody(name, body, own);
    Object.assign(uses, laid.uses);
    Object.assign(joins, laid.joins);
    Object.assign(ports, laid.ports);
    Object.assign(sites, laid.sites);
  }

  for (const [key, joint] of Object.entries(input.joints ?? {})) {
    joins[key] = {
      type: joint.type,
      from: A.ref(joint.parent, `joint/${key}`),
      to: A.ref(joint.child, `joint/${key}`),
      range: joint.range,
      ...(joint.home !== undefined ? { home: joint.home } : {}),
      ...(joint.drive !== undefined ? { drive: joint.drive } : {}),
    };
    controls[key] = { joint: key };
  }
  for (const [key, mount] of Object.entries(input.mounts ?? {})) {
    uses[key] = asPartUse(mount.part);
    joins[key] = A.fixed(
      A.ref(mount.body, `mount/${key}`),
      A.ref(key, mount.port ?? "base"),
    );
  }

  return A.assemble({
    base: input.base,
    uses,
    joins,
    ports: { ...ports, ...input.exports?.ports },
    sites: { ...sites, ...input.exports?.sites },
    controls: { ...controls, ...input.exports?.controls },
    ...(input.exports?.bands !== undefined ? { bands: input.exports.bands } : {}),
    ...(input.webs !== undefined
      ? {
          webs: Object.fromEntries(
            Object.entries(input.webs).map(([name, { lines, ...web }]) => [
              name,
              {
                ...web,
                lines: lines.map((line) =>
                  line.map(({ on, at }) => ({ at: A.ref(on, "web"), offset: at }))),
              },
            ]),
          ),
        }
      : {}),
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
  });
}
