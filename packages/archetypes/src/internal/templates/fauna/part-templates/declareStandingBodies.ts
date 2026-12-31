import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeChain } from "../../../../templates/mechanisms/AutoMovieArchetypeChain";
import { AutoMovieArchetypeSkin } from "../../../../templates/mechanisms/AutoMovieArchetypeSkin";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { IMountedPart } from "../templates/IMountedPart";
import { AutoMovieArchetypeLeaves } from "../../../../templates/mechanisms/AutoMovieArchetypeLeaves";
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
  layout?: "growth" | { readonly leaves: readonly string[] },
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref(input.base, "base"),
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

  // Lay the ports before their bodies so each join can use its actual child.
  const connections: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const variants: IAutoMoviePartAssembly.IVariant[] = [];
  const joints = Object.entries(input.joints ?? {}).map(([key, joint]) => {
    const { parent, child, at, turn } = joint;
    const port = `joint/${key}`;
    frame(parent)[port] = placedPort({ at, turn });
    frame(child)[port] = placedPort({ ...(joint.childPlace ?? { at, turn }), accepts: "base" });
    const stops = joint.stops?.map(({ point, plane }, index) => {
      const name = `stop/${key}/${index}`;
      frame(child)[name] = placedPort({ at: point });
      frame(parent)[name] = placedPort(plane);
      return { point: AutoMovieArchetypePart.ref(child, name), plane: AutoMovieArchetypePart.ref(parent, name) };
    });
    return { key, joint, parent, child, port, stops };
  });
  const mounted: Record<string, IAutoMoviePartUse> = {};
  for (const [key, mount] of Object.entries(input.mounts ?? {})) {
    const { body } = mount;
    const port = `mount/${key}`;
    frame(body)[port] = placedPort(mount);
    mounted[key] = asPartUse(mount.part);
    connections[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(body, port), AutoMovieArchetypePart.ref(key, mount.port ?? "base"));
  }
  const lineAnchor = ({ on, at }: IStandingBodies.IAnchor) => {
    frame(on)["line/anchor"] ??= placedPort({});
    return { at: AutoMovieArchetypePart.ref(on, "line/anchor"), offset: at };
  };
  const lines = input.lines === undefined ? undefined : Object.fromEntries(
    Object.entries(input.lines).map(([name, { from, to, ...line }]) => [
      name, { ...line, from: lineAnchor(from), to: lineAnchor(to) },
    ] as const),
  );
  const webs = input.webs === undefined ? undefined : Object.fromEntries(
    Object.entries(input.webs).flatMap(([name, { lines, ...web }]) => {
      const surface = AutoMovieArchetypeSkin.declare({
        outcome: "drawn",
        web: {
          ...web,
          lines: lines.map((line) => line.map(({ on, at }) => {
            frame(on)["web"] ??= placedPort({});
            return { at: AutoMovieArchetypePart.ref(on, "web"), offset: at };
          })),
        },
      });
      return surface.contact === "none" ? [[name, surface.web] as const] : [];
    }),
  );
  for (const [name, body] of Object.entries(input.bodies)) {
    const laid = layBody(name, body, frames.get(name) ?? {});
    Object.assign(uses, laid.uses);
    groups.push(...laid.groups);
    Object.assign(joins, laid.joins);
    Object.assign(ports, laid.ports);
    Object.assign(sites, laid.sites);
  }
  Object.assign(uses, mounted);
  const branches: Record<string, IMountedPart> = {};
  for (const { key, joint, parent, child, port, stops } of joints) {
    const { type, range, home, drive, travel } = joint;
    const from = AutoMovieArchetypePart.ref(parent, port);
    const motion = {
      type, range,
      ...(stops === undefined ? {} : { stops }),
      ...(home === undefined ? {} : { home }),
      ...(drive === undefined ? {} : { drive }),
    };
    if (layout === "growth" && travel === undefined) {
      branches[child] = {
        part: uses[child]!, at: from, demand: { mount: port }, joinName: key, joint: motion,
      };
    } else if (layout !== "growth" && layout?.leaves.includes(child) && type === "hinge" && range !== "endless" &&
      drive === undefined && travel === undefined && stops === undefined) {
      const opening = AutoMovieArchetypeLeaves.part({
        base: parent, body: uses[parent]!,
        leaves: {
          [child]: {
            part: uses[child]!, at: from, demand: { mount: port }, joinName: key, swing: range, home,
          },
        },
      });
      Object.assign(uses, opening.uses);
      Object.assign(joins, opening.joins);
      Object.assign(controls, opening.controls);
    } else {
      const axis = { ...motion, from, to: AutoMovieArchetypePart.ref(child, port) };
      if (travel === undefined) joins[key] = axis;
      else variants.push(...travelVariants(key, axis, travel));
      controls[key] = { joint: key };
    }
  }
  if (layout === "growth") {
    const tree = AutoMovieArchetypeChain.growth({ base: input.base, body: uses[input.base]! }, branches);
    Object.assign(uses, tree.uses);
    Object.assign(joins, tree.joins);
    Object.assign(controls, tree.controls);
  }
  Object.assign(joins, connections);

  const assembly: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: input.base,
    ...(groups.length ? { groups } : {}),
    uses,
    joins,
    ports: { ...ports, ...input.exports?.ports },
    sites: { ...sites, ...input.exports?.sites },
    controls: { ...controls, ...input.exports?.controls },
    ...(input.exports?.bands !== undefined ? { bands: input.exports.bands } : {}),
    ...(webs === undefined ? {} : { webs }),
    ...(lines === undefined ? {} : { lines }),
    ...(variants.length === 0 ? {} : { variants }),
    ...(input.totalKg !== undefined ? { totalKg: input.totalKg } : {}),
    ...(input.rig !== undefined ? { rig: input.rig } : {}),
  });
  return input.counts === undefined
    ? assembly
    : statedCounts(assembly, input.base, input.counts);
}
