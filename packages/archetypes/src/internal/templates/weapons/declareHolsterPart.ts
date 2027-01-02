import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

const HOLSTER_RIDES: Readonly<Record<string, number>> = {
  midRide: 0,
  lowRide: -0.0381,
  highRide: 0.0381,
};

function readMeasure(record: Readonly<Record<string, unknown>>, key: string, fallback: Measure): Measure {
  const value = record[key];
  if (typeof value === "number" || (typeof value === "object" && value !== null)) {
    return value as Measure;
  }
  return fallback;
}

/** Declare a holster, scabbard, sheath, quiver or cartridge pouch with ride offset, lining and exposed clearance. */
export function declareHolsterPart(input: {
  readonly kind?: "holster" | "scabbard" | "sheath" | "quiver" | "pouch";
  readonly model?: string;
  readonly ride?: Measure;
  readonly length?: Measure;
  readonly width?: Measure;
  readonly depth?: Measure;
  readonly thickness?: Measure;
  readonly wall?: Measure;
  readonly exposed?: Measure;
  readonly loopThickness?: Measure;
  readonly loopHeight?: Measure;
  readonly loopWidth?: Measure;
  readonly strap?: Readonly<Record<string, unknown>>;
  readonly slots?: number;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<string, string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "holster";
  const defaults = {
    holster: { length: 0.16, width: 0.08, depth: 0.15, thickness: 0.05, mass: 0.22 },
    scabbard: { length: 0.815, width: 0.0784, depth: 0.026, thickness: 0.02, mass: 0.45 },
    sheath: { length: 0.34, width: 0.051, depth: 0.022, thickness: 0.014, mass: 0.1 },
    quiver: { length: 0.5, width: 0.09, depth: 0.09, thickness: 0.09, mass: 0.65 },
    pouch: { length: 0.147, width: 0.216, depth: 0.0432, thickness: 0.0432, mass: 0.45 },
  }[kind]!;
  const length = input.length ?? defaults.length;
  const width = input.width ?? defaults.width;
  const depth = input.depth ?? defaults.depth;
  const thickness = input.thickness ?? defaults.thickness;
  const wall = input.wall ?? 0.004;
  const modelRide = kind === "holster" && input.model !== undefined && Object.hasOwn(HOLSTER_RIDES, input.model)
    ? HOLSTER_RIDES[input.model]
    : undefined;
  const ride = input.ride ?? modelRide ?? 0;
  const exposed = input.exposed ?? 0;
  const shellLength = AutoMovieArchetypeMeasure.difference(length, exposed);
  const twiceWall = AutoMovieArchetypeMeasure.product([2, wall]);
  const colors = {
    body: input.colors?.body ?? "#4a3324",
    throat: input.colors?.throat ?? "#5b4230",
    lining: input.colors?.lining ?? "#2c2118",
  };
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const parts: Record<string, Part> = {
    body: {
      shape: { type: "box", width, height: shellLength, depth },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, shellLength]), 0],
      material: "leather", color: colors.body, hollow: wall, weight: { type: "allocated" },
    },
    lining: {
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.difference(width, twiceWall),
        height: AutoMovieArchetypeMeasure.difference(shellLength, wall),
        depth: AutoMovieArchetypeMeasure.difference(thickness, twiceWall),
      },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, shellLength]), 0],
      material: "fabric", color: colors.lining, weight: { type: "drawing" },
    },
    loop: {
      shape: { type: "box", width: input.loopThickness ?? 0.012, height: input.loopHeight ?? 0.07, depth: input.loopWidth ?? 0.045 },
      at: [halfWidth, ride, 0],
      material: "leather", color: colors.body, weight: { type: "allocated" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    belt: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([halfWidth, ride, 0], [-1, 0, 0], [0, 1, 0]),
    }),
    mount: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([halfWidth, AutoMovieArchetypeMeasure.difference(ride, 0.07), 0], []),
    }),
  };
  if (kind === "holster") {
    parts.flap = {
      shape: { type: "box", width, height: 0.06, depth: 0.01 },
      at: [0, AutoMovieArchetypeMeasure.sum([shellLength, 0.02]), 0],
      material: "leather", color: colors.throat, weight: { type: "allocated" },
    };
    if (input.strap !== undefined) {
      const strapWidth = readMeasure(input.strap, "width", 0.025);
      const strapHeight = readMeasure(input.strap, "height", 0.02);
      const strapDepth = readMeasure(input.strap, "depth", 0.02);
      const strapOpen = readMeasure(input.strap, "open", 150);
      parts.strap = {
        shape: { type: "box", width: strapWidth, height: strapHeight, depth: strapDepth },
        at: [0, shellLength, 0],
        material: "leather", color: colors.body, weight: { type: "allocated" },
        motion: { type: "hinge", range: [0, strapOpen], control: "snap" },
      };
      sites.snap = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, shellLength, 0], []),
      });
    }
  }
  if (kind === "scabbard" || kind === "sheath") {
    parts.throat = {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([1.1, width]), height: 0.05, depth: AutoMovieArchetypeMeasure.product([1.1, depth]) },
      at: [0, AutoMovieArchetypeMeasure.sum([shellLength, 0.025]), 0],
      material: "leather", color: colors.throat, hollow: wall, weight: { type: "allocated" },
    };
    sites.mouth = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([shellLength, 0.05]), 0], [0, 1, 0], [1, 0, 0]),
    });
  }
  let draw: IAutoMoviePartAssembly["draw"];
  const addSlotSites = (count: number): void => {
    draw = AutoMovieArchetypeDraw.draw<"slots">({
      family: "holster",
      units: { slots: "" },
      fixed: { slots: count },
      limits: {
        slots: AutoMovieArchetypeDraw.limitCount(0, "Carrier slot count is a whole number."),
      },
    });
    for (let index = 0; index < count; index += 1) {
      const column = index % 4;
      const rowIndex = (index - column) / 4;
      const xFactor = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([column, 0.1]), 0.15);
      const zFactor = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([rowIndex, 0.12]), 0.3);
      sites[`slot${index + 1}`] = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([
          AutoMovieArchetypeMeasure.product([xFactor, width]),
          0.003,
          AutoMovieArchetypeMeasure.product([zFactor, depth]),
        ], []),
      });
    }
  };
  if (kind === "quiver") {
    sites.mount = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([shellLength, ride]), 0], []),
    });
    addSlotSites(input.slots ?? 12);
  }
  if (kind === "pouch") {
    parts.lid = {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([1.05, width]), height: 0.045, depth: AutoMovieArchetypeMeasure.product([1.05, depth]) },
      at: [0, AutoMovieArchetypeMeasure.product([0.85, shellLength]), 0],
      material: "leather", color: colors.throat, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 115], control: "lid" },
    };
    addSlotSites(input.slots ?? 20);
  }
  return buildAssembly({
    parts,
    sites,
    ...(draw === undefined ? {} : { draw }),
    totalKg: input.kg ?? defaults.mass,
  });
}
