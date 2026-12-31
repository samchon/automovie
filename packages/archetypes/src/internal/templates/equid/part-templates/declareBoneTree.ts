import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import type { IBoneTree } from "./IBoneTree";
import { asPartUse } from "./asPartUse";
import { layBody } from "./layBody";
import { placedPort } from "./placedPort";

/**
 * Join bones into one assembly.
 *
 * A bone with more than one axis hangs on a chain of empty frames, one for each axis before
 * its last. All of them share the bone's origin and its axes at rest. Each exposed bone
 * and every site is also a public port of its name.
 */
export function declareBoneTree(input: IBoneTree): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref(input.base, "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bones: readonly (readonly [string, IBoneTree.IBone])[] =
    Object.entries(input.bones);
  const children = new Map<string, Record<string, IAutoMoviePartPort>>();
  for (const [child, bone] of bones) {
    const { parent } = bone;
    if (parent === undefined) continue;
    let attached = children.get(parent);
    if (attached === undefined) {
      attached = {};
      children.set(parent, attached);
    }
    attached[`bone/${child}`] = placedPort(bone.basis ?? bone);
    if (bone.basis !== undefined) {
      const basis = `${child}/basis`;
      uses[basis] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        in: placedPort({ accepts: "base" }),
        out: placedPort(bone),
      }));
      joins[basis] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(parent, `bone/${child}`), AutoMovieArchetypePart.ref(basis, "in"));
    }
  }

  for (const [name, bone] of bones) {
    const axes: readonly (readonly [string, IBoneTree.IAxis])[] =
      Object.entries(bone.axes ?? {});
    const own: Record<string, IAutoMoviePartPort> = {
      [name]: placedPort({ accepts: "both" }),
    };
    if (name === input.base) own["base"] = placedPort({ accepts: "both" });
    const attached = children.get(name);
    if (attached !== undefined) Object.assign(own, attached);
    for (const [key, mount] of Object.entries(bone.mounts ?? {})) {
      own[`mount/${key}`] = placedPort(mount);
      uses[key] = asPartUse(mount.part);
      joins[key] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(name, `mount/${key}`),
        AutoMovieArchetypePart.ref(key, mount.port ?? "base"),
      );
    }

    // The frame that each axis turns in, from the bone that carries this one.
    axes.forEach(([key, axis], k) => {
      const last: boolean = k === axes.length - 1;
      const seat: string = `${name}/${k}`;
      const moved: string = last ? name : `${name}/${k + 1}`;
      uses[seat] = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          // The first frame stands at the bone's rest, and each later one on the axis before it.
          in: placedPort({
            ...(k > 0 ? { turn: axes[k - 1]![1].turn } : {}),
            accepts: "base",
          }),
          out: placedPort({ turn: axis.turn }),
        }),
      );
      if (last) own["in"] = placedPort({ turn: axis.turn, accepts: "base" });
      const joint: IAutoMoviePartAxis = {
        type: axis.type ?? "hinge",
        from: AutoMovieArchetypePart.ref(seat, "out"),
        to: AutoMovieArchetypePart.ref(moved, "in"),
        range: axis.range,
        ...(axis.home !== undefined ? { home: axis.home } : {}),
        ...(axis.drive !== undefined ? { drive: axis.drive } : {}),
      };
      if (axis.enabled === undefined) {
        joins[key] = joint;
        controls[key] = { joint: key };
      } else {
        const count = { name: key, value: 1, least: 1, reason: "Each axis joins two frames." };
        groups.push(
          {
            index: "axis",
            count,
            enabled: axis.enabled,
            atFirst: { joins: { [key]: joint }, controls: { [key]: { joint: key } } },
          },
          {
            index: "axis",
            count,
            enabled: difference<never>(1, axis.enabled),
            atFirst: { joins: { [key]: AutoMovieArchetypePart.fixed(joint.from, joint.to) } },
          },
        );
      }
    });
    if (bone.parent !== undefined)
      joins[`bone/${name}`] = AutoMovieArchetypePart.fixed(
        bone.basis === undefined ? AutoMovieArchetypePart.ref(bone.parent, `bone/${name}`) : AutoMovieArchetypePart.ref(`${name}/basis`, "out"),
        axes.length > 0 ? AutoMovieArchetypePart.ref(`${name}/0`, "in") : AutoMovieArchetypePart.ref(name, name),
      );

    const laid = layBody(name, bone, own);
    Object.assign(uses, laid.uses);
    groups.push(...laid.groups);
    Object.assign(joins, laid.joins);
    if (!bone.internal) ports[name] = AutoMovieArchetypePart.ref(name, name);
    Object.assign(ports, laid.ports);
    Object.assign(sites, laid.sites);
  }

  return AutoMovieArchetypePart.assemble({
    base: input.base,
    ...(groups.length ? { groups } : {}),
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
