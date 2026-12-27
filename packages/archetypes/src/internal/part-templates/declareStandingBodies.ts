import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { IStandingBodies } from "./IStandingBodies";
import { asPartUse } from "./asPartUse";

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
    const framePorts: Record<string, IAutoMoviePartPort> = {};
    const frameSites: Record<
      string,
      IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>
    > = {};
    if (name === input.base) framePorts["base"] = port({ accepts: "both" });
    for (const [key, solid] of Object.entries(body.solids ?? {})) {
      const use: string = `${name}/${key}`;
      framePorts[`solid/${key}`] = port(solid);
      uses[use] = A.use(
        A.leaf({
          element: {
            shape: solid.shape,
            ...(solid.material !== undefined ? { material: solid.material } : {}),
            weight:
              "share" in solid
                ? { type: "allocated", share: solid.share }
                : solid.weight,
          },
          ports: { origin: port({ at: solid.origin, accepts: "base" }) },
          ...(solid.drawing !== undefined ? { drawing: solid.drawing } : {}),
        }),
      );
      joins[use] = A.fixed(A.ref(name, `solid/${key}`), A.ref(use, "origin"));
    }
    for (const [key, { at, turn, ...site }] of Object.entries(body.sites ?? {})) {
      framePorts[key] = port({ at, turn });
      frameSites[key] = { frame: frame({ at, turn }), ...site };
      ports[key] = A.ref(name, key);
      sites[key] = A.ref(name, key);
    }
    for (const [key, stated] of Object.entries(body.ports ?? {})) {
      framePorts[key] = port(stated);
      ports[key] = A.ref(name, key);
    }
    for (const [key, joint] of Object.entries(input.joints ?? {})) {
      if (joint.parent === name) framePorts[`joint/${key}`] = port(joint);
      if (joint.child === name)
        framePorts[`joint/${key}`] = port({ ...joint, accepts: "base" });
    }
    for (const [key, mount] of Object.entries(input.mounts ?? {}))
      if (mount.body === name) framePorts[`mount/${key}`] = port(mount);
    uses[name] = A.use(A.frame(framePorts, frameSites));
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
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
  });
}

function port({
  accepts,
  fit,
  ...place
}: IStandingBodies.IPort): IAutoMoviePartPort {
  return {
    frame: frame(place),
    accepts: accepts ?? "support",
    ...(fit !== undefined ? { fit } : {}),
  };
}

function frame({
  at,
  turn,
}: IStandingBodies.IPlace): IAutoMoviePartPort["frame"] {
  return { xyz: at ?? [0, 0, 0], xyzw: turn ?? [0, 0, 0, 1] };
}
