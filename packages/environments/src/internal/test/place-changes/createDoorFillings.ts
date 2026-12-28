import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { plainDoor } from "./plainDoor";

/** What a slot for a door demands, a filling that meets it and one that breaks each part of it. */
export function createDoorFillings(): {
  readonly demand: IAutoMoviePartSlot.IDemand;
  readonly met: IAutoMoviePartUse;

  /** Each filling with the kind and value of its one finding and the demand that it breaks. */
  readonly broken: readonly {
    readonly use: IAutoMoviePartUse;
    readonly kind: "reference" | "conflict" | "range";
    readonly demand: string;
    readonly value: string | number;
  }[];
} {
  const demand: IAutoMoviePartSlot.IDemand = {
    mount: "mount",
    ports: { mount: { accepts: "base" } },
    sites: { way: { surface: "patch" } },
    controls: { swing: { unit: "degrees" } },
    maxSize: { x: 1.1 },
  };
  const door: IAutoMoviePartAssembly = plainDoor();
  const use = (part: IAutoMoviePartAssembly): IAutoMoviePartUse => ({ part, slot: { demand } });
  return {
    demand,
    met: use(door),
    broken: [
      { use: use({ ...door, ports: {} }), kind: "reference", demand: "mount", value: "mount" },
      {
        use: use(plainDoor({ accepts: "support" })),
        kind: "conflict",
        demand: "ports.mount.accepts",
        value: "support",
      },
      {
        use: use({ ...door, sites: { tip: door.sites!.tip! } }),
        kind: "reference",
        demand: "sites.way",
        value: "way",
      },
      {
        use: use({ ...door, sites: { way: door.sites!.tip! } }),
        kind: "conflict",
        demand: "sites.way.surface",
        value: "point",
      },
      {
        use: use({ ...door, controls: {} }),
        kind: "reference",
        demand: "controls.swing",
        value: "swing",
      },
      {
        use: use(plainDoor({ joint: "slide" })),
        kind: "conflict",
        demand: "controls.swing.unit",
        value: "m",
      },
      // Two jambs of 0.15 m beside a way of 0.9 m.
      { use: use(plainDoor({ jamb: 0.15 })), kind: "range", demand: "maxSize.x", value: 1.2 },
    ],
  };
}
