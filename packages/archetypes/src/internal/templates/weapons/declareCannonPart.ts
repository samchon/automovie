import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCannon } from "../../../templates/weapons/AutoMovieArchetypeCannon";
import { CANNON_MORTAR_MODELS } from "./CANNON_MORTAR_MODELS";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a field gun, naval gun, mortar or swivel gun with model sizing, wheels, rolling bands and controls. */
export function declareCannonPart(input: {
  readonly kind?: AutoMovieArchetypeCannon.Kind;
  readonly model?: string;
  readonly served?: boolean;
  readonly length?: Measure;
  readonly bore?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"tube" | "wood" | "iron", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "fieldGun";
  const mortarModels: Readonly<Record<string, { readonly bore: number; readonly length: number }>> = CANNON_MORTAR_MODELS;
  const preset = kind === "mortar" && input.model !== undefined && Object.hasOwn(mortarModels, input.model)
    ? mortarModels[input.model]
    : undefined;
  const length = input.length ?? preset?.length ?? (kind === "fieldGun" ? 1.93 : kind === "navalGun" ? 2.9 : kind === "mortar" ? 1.83 : 0.9);
  const bore = input.bore ?? preset?.bore ?? (kind === "fieldGun" ? 0.093 : kind === "navalGun" ? 0.16 : 0.077);
  const axis = 1.1;
  const radius = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, bore]), 0.05]);
  const inner = AutoMovieArchetypeMeasure.product([0.5, bore]);
  const colors = {
    tube: input.colors?.tube ?? "#8c6a3a",
    wood: input.colors?.wood ?? "#6b5a3e",
    iron: input.colors?.iron ?? "#3f4246",
  };
  const parts: Record<string, Part> = {};
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {};
  const partSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const barrelFrame = AutoMovieArchetypeLocalFrame.turns([0, axis, 0], [{ axis: "x", degrees: 90 }]);
  const tubeStations = (end: Measure) => [
    { y: 0, outer: radius, inner },
    { y: end, outer: radius, inner },
  ];
  if (kind === "mortar") {
    const mortarStep = AutoMovieArchetypeMeasure.product([Math.SQRT1_2, length]);
    const ventStep = AutoMovieArchetypeMeasure.product([Math.SQRT1_2, 0.2]);
    parts.mortar = {
      shape: { type: "tube", stations: tubeStations(length) },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.25, 0], [{ axis: "x", degrees: 45 }]),
      material: "iron", color: colors.tube, weight: { type: "allocated" },
    };
    parts.bed = {
      shape: { type: "box", width: 1.2, height: 0.3, depth: 1.6 },
      at: [0, 0.15, 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    };
    sites.mouth = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([0.25, mortarStep]), mortarStep], [0, Math.SQRT1_2, Math.SQRT1_2], [1, 0, 0]),
    });
    sites.vent = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([0.25, ventStep]), ventStep], [0, Math.SQRT1_2, -Math.SQRT1_2], [1, 0, 0]),
    });
    return buildAssembly({
      parts,
      sites,
      ports: { mouth: AutoMovieArchetypeLocalFrame.port(sites.mouth.frame, "support") },
      totalKg: input.kg ?? 1670,
    });
  }
  if (kind === "swivelGun") {
    parts.gun = {
      shape: { type: "tube", stations: tubeStations(length) },
      frame: barrelFrame,
      material: "bronze", color: colors.tube, weight: { type: "allocated" },
      motion: { type: "hinge", range: [-10, 25], control: "elevation" },
    };
    parts.tiller = {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.015 }, { y: 0.7, outer: 0.015 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.27, 0], [{ axis: "x", degrees: -90 }]),
      material: "wood", color: colors.wood, weight: { type: "allocated" },
      motion: { type: "hinge", range: "endless", control: "traverse" },
    };
    sites.mouth = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, axis, length], [0, 0, 1], [1, 0, 0]),
    });
    sites.vent = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([axis, 0.02]), 0.2], [0, 1, 0], [1, 0, 0]),
    });
    sites.tiller = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0.27, -0.7], [0, 0, -1], [0, 1, 0]),
    });
    return buildAssembly({ parts, sites, totalKg: input.kg ?? 45 });
  }
  const track = kind === "navalGun" ? 0.7 : 1.524;
  const wheelRadius = kind === "navalGun" ? 0.2 : 0.7239;
  const wheelHalfWidth = kind === "navalGun" ? 0.05 : 0.035;
  const halfTrack = AutoMovieArchetypeMeasure.product([0.5, track]);
  parts.barrel = {
    shape: { type: "tube", stations: tubeStations(length) },
    frame: barrelFrame,
    material: kind === "fieldGun" ? "bronze" : "iron",
    color: colors.tube,
    weight: { type: "allocated" },
    motion: { type: "slide", range: [0, kind === "fieldGun" ? 1.6 : 0.5], control: "recoil" },
  };
  const wheelSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
  });
  for (const [name, sign, control, road] of [["leftWheel", 1, "leftSpin", "leftRoad"], ["rightWheel", -1, "rightSpin", "rightRoad"]] as const) {
    parts[name] = {
      shape: {
        type: "torus",
        radius: wheelRadius,
        tube: 0.04,
      },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([sign, halfTrack]), wheelRadius, 0],
        [{ axis: "z", degrees: 90 }],
      ),
      material: "wood", color: colors.wood, weight: { type: "allocated" },
      motion: { type: "hinge", range: "endless", control },
      sites: { hub: wheelSite },
    };
    partSites[name] = AutoMovieArchetypePart.ref(name, "hub");
    partSites[control] = AutoMovieArchetypePart.ref(name, "hub");
    bands[road] = {
      at: AutoMovieArchetypePart.ref(name, "base"),
      axis: { joint: name },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: wheelRadius,
      interval: [-wheelHalfWidth, wheelHalfWidth],
      material: "iron",
    };
  }
  parts.carriage = {
    shape: { type: "box", width: track, height: 0.2, depth: 1.8 },
    at: [0, wheelRadius, -0.3],
    material: "wood", color: colors.wood, weight: { type: "allocated" },
    motion: { type: "hinge", range: [-8, 12], control: "elevation" },
  };
  parts.screw = {
    shape: { type: "tube", stations: [{ y: 0, outer: 0.02 }, { y: 0.25, outer: 0.02 }] },
    at: [0, AutoMovieArchetypeMeasure.difference(wheelRadius, 0.1), -0.9],
    material: "iron", color: colors.iron, weight: { type: "allocated" },
    motion: { type: "hinge", range: "endless", control: "screw" },
  };
  parts.screwHead = {
    shape: { type: "box", width: 0.16, height: 0.03, depth: 0.08 },
    at: [0, AutoMovieArchetypeMeasure.sum([wheelRadius, 0.06]), -0.9],
    material: "iron", color: colors.iron, weight: { type: "allocated" },
    motion: { type: "slide", range: [-0.1, 0.1], control: "screwRise" },
  };
  parts.trail = {
    shape: { type: "box", width: 0.14, height: 0.14, depth: 1.9 },
    at: [0, AutoMovieArchetypeMeasure.difference(wheelRadius, 0.1), -0.95],
    material: "wood", color: colors.wood, weight: { type: "allocated" },
  };
  sites.mouth = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, axis, length], [0, 0, 1], [1, 0, 0]),
  });
  sites.vent = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([axis, 0.02]), 0.15], [0, 1, 0], [1, 0, 0]),
  });
  sites.axle = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, wheelRadius, 0], []),
  });
  sites.trail = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(wheelRadius, 0.1), -1.9], []),
  });
  sites.limber = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, wheelRadius, -2.2], []),
  });
  sites.screw = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([wheelRadius, 0.06]), -0.9], []),
  });
  if (kind === "fieldGun" && input.served !== false) {
    sites.handspike = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(wheelRadius, 0.03), -1.5], []),
    });
    sites.primer = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([axis, 0.02]), 0.15], [0, 1, 0], [1, 0, 0]),
    });
    sites.lanyard = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([axis, 0.02]), -3.5], []),
    });
  } else {
    sites.primer = sites.vent;
  }
  if (kind === "navalGun") {
    for (const [name, x, z, spin] of [
      ["foreLeftWheel", 1, 0.6, "foreLeftSpin"],
      ["foreRightWheel", -1, 0.6, "foreRightSpin"],
      ["hindLeftWheel", 1, -0.6, "hindLeftSpin"],
      ["hindRightWheel", -1, -0.6, "hindRightSpin"],
    ] as const) {
      parts[name] = {
        shape: { type: "tube", stations: [{ y: -0.05, outer: 0.2 }, { y: 0.05, outer: 0.2 }] },
        frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([x, 0.5]), 0.2, z], [{ axis: "z", degrees: 90 }]),
        material: "wood", color: colors.wood, weight: { type: "allocated" },
        motion: { type: "hinge", range: "endless", control: spin },
        sites: { hub: wheelSite },
      };
      partSites[spin] = AutoMovieArchetypePart.ref(name, "hub");
      bands[`${spin}Road`] = {
        at: AutoMovieArchetypePart.ref(name, "base"),
        axis: { joint: name },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: 0.2,
        interval: [-0.05, 0.05],
        material: "wood",
      };
    }
    parts.trucks = {
      shape: { type: "box", width: 1, height: 0.16, depth: 1.6 },
      at: [0, 0.08, 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    };
  }
  return buildAssembly({
    parts,
    sites,
    partSites,
    bands,
    totalKg: input.kg ?? (kind === "fieldGun" ? 809.3 : 3540),
  });
}
