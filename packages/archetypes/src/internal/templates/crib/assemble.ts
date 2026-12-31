import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

import type { Joint } from "./Joint";
import type { Mechanism } from "./Mechanism";
import type { Place } from "./Place";
import type { Site } from "./Site";
import { port } from "./port";

/** Assemble members, solids, sites and joints with public primitives. */
export function assemble(thing: Mechanism): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const contacts: Record<string, Record<string, Site>> = {};

  for (const name of Object.keys(thing.members)) {
    frames[name] = {};
    contacts[name] = {};
  }
  frames.body!.base = port(thing.base?.at ?? [0, 0, 0], thing.base?.turn, thing.base?.accepts ?? "base", thing.base?.fit);
  ports.base = AutoMovieArchetypePart.ref("body", "base");

  const join = (name: string, carrier: string, place: Joint | Place, target: IAutoMoviePartRef): void => {
    const source = AutoMovieArchetypePart.ref(carrier, `${name}Mount`);
    frames[carrier]![`${name}Mount`] = port(place.at, place.turn, "support");
    if (!("type" in place)) {
      joins[name] = AutoMovieArchetypePart.fixed(source, target);
      return;
    }
    const base = {
      type: place.type,
      from: source,
      to: target,
      range: place.range,
      ...(place.home === undefined ? {} : { home: place.home }),
      ...(place.drive === undefined ? {} : { drive: place.drive }),
      ...(place.when === undefined ? {} : { when: place.when }),
    };
    joins[name] = base as IAutoMoviePartAxis;
    controls[name] = { joint: name };
  };

  for (const [name, member] of Object.entries(thing.members)) {
    if (name !== "body") {
      const on = member.on ?? "body";
      frames[name]!.root = port(
        member.joint?.at ?? member.mount?.at ?? [0, 0, 0],
        member.joint?.turn ?? member.mount?.turn,
        member.mount?.accepts ?? "base",
        member.mount?.fit,
      );
      join(name, on, member.joint ?? member.mount ?? { at: [0, 0, 0] }, AutoMovieArchetypePart.ref(name, "root"));
    }
    for (const [key, solid] of Object.entries(member.solids ?? {})) {
      const id = `${name}-${key}`;
      const localPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
        origin: port(solid.origin ?? [0, 0, 0], undefined, "base"),
        ...(solid.ports ?? {}),
      };
      const localSites: Record<string, Site> = {};
      for (const [siteName, site] of Object.entries(solid.sites ?? {})) {
        localPorts[siteName] = { frame: site.frame, accepts: "support" };
        localSites[siteName] = site;
        const ref = AutoMovieArchetypePart.ref(id, siteName);
        ports[siteName] = ref;
        sites[siteName] = ref;
      }
      const material = AutoMovieArchetypeMatter.weighed(solid.material);
      const element = {
        ...material,
        shape: solid.shape,
        ...(solid.color === undefined ? {} : { color: solid.color }),
        ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
        ...(solid.roughness === undefined ? {} : { roughness: solid.roughness }),
        ...(solid.baseColor === undefined ? {} : { baseColor: solid.baseColor }),
        ...(solid.emissive === undefined ? {} : { emissive: solid.emissive }),
        ...(solid.weight === undefined ? {} : { weight: solid.weight }),
      } as IAutoMoviePartLeaf["element"];
      const drawing = solid.drawing ?? thing.drawings?.[id];
      const leaf = AutoMovieArchetypePart.leaf({
        element,
        ports: localPorts,
        ...(Object.keys(localSites).length === 0 ? {} : { sites: localSites }),
        ...(drawing === undefined ? {} : { drawing }),
        ...(solid.yields === undefined ? {} : { yields: solid.yields }),
      });
      let leafUse = AutoMovieArchetypePart.use(leaf);
      if (solid.copies !== undefined) {
        leafUse = AutoMovieArchetypePart.repeat(leafUse, Object.keys(solid.copies).map((key) => ({ key })));
        uses[id] = leafUse;
        for (const [copy, at] of Object.entries(solid.copies)) {
          const placeName = `solid-${key}-${copy}`;
          frames[name]![placeName] = port(at, solid.turn ?? (solid.out === undefined ? undefined : { out: solid.out }));
          joins[`${id}-${copy}`] = AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref(name, placeName),
            AutoMovieArchetypePart.ref(id, "origin", copy),
          );
        }
        continue;
      }
      if (solid.course !== undefined) leafUse = AutoMovieArchetypePart.course(leafUse, solid.course);
      uses[id] = leafUse;
      const placeName = `solid-${key}`;
      frames[name]![placeName] = port(
        solid.at ?? [0, 0, 0],
        solid.out === undefined ? solid.turn : { out: solid.out },
      );
      joins[id] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(name, placeName),
        AutoMovieArchetypePart.ref(id, "origin"),
      );
    }
    for (const [key, site] of Object.entries(member.sites ?? {})) {
      contacts[name]![key] = site;
      frames[name]![key] = { frame: site.frame, accepts: "support" };
      sites[key] = AutoMovieArchetypePart.ref(name, key);
      ports[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, place] of Object.entries(member.ports ?? {})) {
      frames[name]![key] = port(place.at, place.turn, place.accepts ?? "support", place.fit);
      ports[key] = AutoMovieArchetypePart.ref(name, key);
    }
  }

  for (const [name, fixture] of Object.entries(thing.fixtures ?? {})) {
    uses[name] = "part" in fixture.part
      ? fixture.part
      : AutoMovieArchetypePart.use(fixture.part);
    const on = fixture.on ?? "body";
    join(name, on, fixture.by, AutoMovieArchetypePart.ref(name, fixture.port ?? "base"));
    for (const [key, own] of Object.entries(fixture.controls ?? {})) {
      controls[key] = AutoMovieArchetypePart.ref(name, own);
    }
    for (const [key, own] of Object.entries(fixture.sites ?? {})) {
      sites[key] = AutoMovieArchetypePart.ref(name, own);
    }
    for (const [key, own] of Object.entries(fixture.ports ?? {})) {
      ports[key] = AutoMovieArchetypePart.ref(name, own);
    }
  }

  for (const name of Object.keys(thing.members)) {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[name]!, contacts[name]!));
  }

  const rig = {
    ...(thing.channels === undefined ? {} : { channels: thing.channels }),
    ...(thing.couplings === undefined ? {} : { couplings: thing.couplings }),
    ...(thing.pairs === undefined
      ? {}
      : {
          symmetries: [
            AutoMovieArchetypeLocalFrame.mirrorSides({
              id: "mirror",
              across: "x",
              pairs: thing.pairs,
              ...(thing.opposed === undefined ? {} : { opposed: thing.opposed }),
              ...(thing.offsets === undefined ? {} : { offsets: thing.offsets }),
            }),
          ],
        }),
  };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    ...(Object.keys(rig).length === 0 ? {} : { rig }),
    ...(thing.guides === undefined ? {} : { guides: thing.guides }),
    ...(thing.totalKg === undefined ? {} : { totalKg: thing.totalKg }),
    ...(thing.draw === undefined ? {} : { draw: thing.draw }),
    ...(thing.groups === undefined ? {} : { groups: thing.groups }),
    ...(thing.outputs === undefined ? {} : { outputs: thing.outputs }),
    ...(thing.lines === undefined ? {} : { lines: thing.lines }),
    ...(thing.lights === undefined ? {} : { lights: thing.lights }),
    ...(thing.ground === undefined ? {} : { ground: thing.ground }),
  });
}
