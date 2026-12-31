import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeRunner } from "../../templates/mechanisms/AutoMovieArchetypeRunner";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";
import type { Additions } from "./Additions";
import { mountJoint } from "./mountJoint";
import { mountParts } from "./mountParts";

const IDENTITY = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;

interface IAddition {
  uses?: Record<string, IAutoMoviePartUse>;
  joins?: Record<string, IAutoMoviePartAssembly["joins"][string]>;
  controls?: Record<string, IAutoMoviePartAssembly.Control>;
  ports?: Record<string, IAutoMoviePartRef>;
  sites?: Record<string, IAutoMoviePartRef>;
  bands?: Record<string, IAutoMoviePartRef>;
}

/** The carrier can itself be articulated, as when a fork steers a wheel. */
export function declareRunner({ base, body, gear, ...exports }: AutoMovieArchetypeRunner.IInput): IAutoMoviePartAssembly {
  const slots: Record<string, IAutoMovieArchetypeMounted | undefined> = {};
  const additions: Additions[] = [];
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [
    ...(exports.rig?.couplings ?? []),
  ];
  for (const [name, entry] of Object.entries(gear)) {
    if (entry === undefined) {
      slots[name] = undefined;
      continue;
    }
    const { steer, ...slot } = entry;
    if (steer === undefined) {
      slots[name] = entry;
      continue;
    }
    const rows: readonly {
      readonly key?: string;
      readonly from: IAutoMoviePartRef;
      readonly suffix: string;
    }[] = "use" in slot.at
      ? [{ from: slot.at, suffix: "" }]
      : Object.entries(slot.at.copies).map(([key, from]) => ({ key, from, suffix: "-" + key }));
    const knuckleName = name + "Knuckle";
    const forkName = name + "Fork";
    const knuckle: IAutoMoviePartFrameOnly = AutoMovieArchetypePart.frame({
      kingpin: { frame: IDENTITY, accepts: "base" },
      axle: { frame: steer.axle, accepts: "support" },
      ...(steer.fork === undefined ? {} : { mount: { frame: IDENTITY, accepts: "support" } }),
    });
    const repeated = (use: IAutoMoviePartUse): IAutoMoviePartUse =>
      "use" in slot.at ? use : AutoMovieArchetypePart.repeat(use, rows.map(({ key }) => ({ key: key! })));
    const uses: IAddition["uses"] = { [knuckleName]: repeated(AutoMovieArchetypePart.use(knuckle)) };
    for (const { key, from, suffix } of rows) {
      const id = steer.name + suffix;
      const mounted = mountJoint({
        id,
        from,
        to: AutoMovieArchetypePart.ref(knuckleName, "kingpin", key),
        joint: { type: "hinge", range: steer.range },
        follows: steer.follows,
      });
      additions.push({
        joins: { [id]: mounted.joint },
        controls: { [id]: mounted.control },
      });
      if (mounted.coupling !== undefined) couplings.push(mounted.coupling);
    }
    if (steer.fork !== undefined) {
      const { part, mount, publish } = steer.fork;
      uses[forkName] = repeated("part" in part ? part : AutoMovieArchetypePart.use(part));
      for (const { key, suffix } of rows) {
        additions.push({
          joins: {
            [forkName + suffix]: AutoMovieArchetypePart.fixed(
              AutoMovieArchetypePart.ref(knuckleName, "mount", key),
              AutoMovieArchetypePart.ref(forkName, mount, key),
            ),
          },
        });
        for (const field of ["controls", "ports", "sites", "bands"] as const)
          for (const [out, own] of Object.entries(publish?.[field] ?? {})) {
            const entry: IAddition = {};
            entry[field] = { [out + suffix]: AutoMovieArchetypePart.ref(forkName, own, key) };
            additions.push(entry);
          }
      }
    }
    additions.push({ uses });
    slots[name] = {
      ...slot,
      at: "use" in slot.at
        ? AutoMovieArchetypePart.ref(knuckleName, "axle")
        : { copies: Object.fromEntries(rows.map(({ key }) => [key!, AutoMovieArchetypePart.ref(knuckleName, "axle", key)])) },
    };
  }
  const rig = couplings.length === (exports.rig?.couplings?.length ?? 0)
    ? exports.rig
    : { ...exports.rig, couplings };
  return mountParts(base, body, slots, { ...exports, ...(rig === undefined ? {} : { rig }) }, additions);
}
