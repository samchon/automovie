import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

const MUL = (share: number, value: Measure): Measure =>
  AutoMovieArchetypeMeasure.product([share, value]);
const HALF = (value: Measure): Measure => MUL(0.5, value);

/** Declare a projectile ball, shot, grenade, stone, shaft or cartridge with measured head/fletching masses. */
export function declareProjectilePart(input: {
  readonly kind?: "ball" | "arrow" | "bolt" | "roundShot" | "grenade" | "cartridge" | "stone";
  readonly model?: string;
  readonly diameter?: Measure;
  readonly length?: Measure;
  readonly head?: Measure;
  readonly headWidth?: Measure;
  readonly headKg?: Measure;
  readonly headMass?: Measure;
  readonly pinch?: Measure;
  readonly fuzeRadius?: Measure;
  readonly gravity?: Measure;
  readonly kg?: Measure;
  readonly mass?: Measure;
  readonly fletching?: Readonly<{
    readonly count?: number;
    readonly length: number;
    readonly height: number;
    readonly place: number;
    readonly thickness?: number;
    readonly mass: number;
  }>;
  readonly colors?: Readonly<Partial<Record<"shaft" | "head" | "vanes" | "ball" | "fuze" | "paper", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "arrow";
  const colors = {
    shaft: input.colors?.shaft ?? "#b98d5b",
    head: input.colors?.head ?? "#55595f",
    vanes: input.colors?.vanes ?? "#d8d5cc",
    ball: input.colors?.ball ?? "#6f6f72",
    fuze: input.colors?.fuze ?? "#3f4a3a",
    paper: input.colors?.paper ?? "#d8cfb8",
  };
  const parts: Record<string, Part> = {};
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {};
  const statedMass = input.kg ?? input.mass;
  if (kind === "cartridge") {
    const diameter = input.diameter ?? 0.0165;
    const length = input.length ?? 0.06604;
    const radius = HALF(diameter);
    parts.paper = {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] },
      material: "paper", color: colors.paper, weight: { type: "allocated" },
    };
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, HALF(length), 0], [0, 0, -1], [0, 1, 0]),
      length,
      radius,
    });
    sites.end = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
    });
    return buildAssembly({ parts, sites, totalKg: statedMass ?? 0.0374 });
  }
  if (kind === "arrow" || kind === "bolt") {
    const shaftDefault = kind === "bolt"
      ? { length: 0.36, diameter: 0.0136, head: 0.077, headWidth: 0.014, mass: 0.068, pinch: 0.03 }
      : { length: 0.7845, diameter: 0.011, head: 0, headWidth: 0, mass: 0.05, pinch: 0.03 };
    const length = input.length ?? shaftDefault.length;
    const diameter = input.diameter ?? shaftDefault.diameter;
    const radius = HALF(diameter);
    const head = input.head ?? shaftDefault.head;
    const headWidth = input.headWidth ?? shaftDefault.headWidth;
    const headWeight = input.headKg ?? input.headMass;
    const woodLength = AutoMovieArchetypeMeasure.difference(length, head);
    parts.shaft = {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: woodLength, outer: radius }] },
      material: "wood", color: colors.shaft, weight: { type: "allocated" },
    };
    if (head !== 0) {
      parts.head = {
        shape: { type: "box", width: headWidth, height: head, depth: headWidth },
        at: [0, AutoMovieArchetypeMeasure.sum([woodLength, HALF(head)]), 0],
        material: "steel", color: colors.head,
        weight: headWeight === undefined ? { type: "allocated" } : { type: "measured", kg: headWeight },
      };
    }
    const feathers = input.fletching;
    let draw: IAutoMoviePartAssembly["draw"];
    if (feathers !== undefined) {
      const count = feathers.count ?? (kind === "bolt" ? 2 : 3);
      draw = AutoMovieArchetypeDraw.draw<"fletchingCount">({
        family: "projectile",
        units: { fletchingCount: "" },
        fixed: { fletchingCount: count },
        limits: {
          fletchingCount: AutoMovieArchetypeDraw.limitCount(0, "Fletching vane count is a whole number."),
        },
      });
      const radial = AutoMovieArchetypeMeasure.sum([radius, HALF(feathers.height)]);
      const vaneKg = count > 0
        ? AutoMovieArchetypeMeasure.ratio(feathers.mass, count)
        : feathers.mass;
      for (let index = 0; index < count; index += 1) {
        const angle: Measure = count === 0
          ? 0
          : AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.product([360, index]), count);
        parts[`vane${index}`] = {
          shape: {
            type: "box",
            width: feathers.thickness ?? 0.0005,
            height: feathers.length,
            depth: feathers.height,
          },
          frame: AutoMovieArchetypeLocalFrame.turns(
            [
              AutoMovieArchetypeMeasure.product([radial, AutoMovieArchetypeMeasure.sin(angle)]),
              feathers.place,
              AutoMovieArchetypeMeasure.product([radial, AutoMovieArchetypeMeasure.cos(angle)]),
            ],
            [{ axis: "y", degrees: angle }],
          ),
          material: "paper", color: colors.vanes,
          weight: { type: "measured", kg: vaneKg },
        };
      }
    }
    sites.nock = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    });
    sites.tip = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
    });
    sites.nockGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, input.pinch ?? shaftDefault.pinch, 0], [0, 0, -1], [0, 1, 0]),
      length: input.pinch ?? shaftDefault.pinch,
      radius,
    });
    sites.shaftGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, HALF(woodLength), 0], [0, 0, -1], [0, 1, 0]),
      length: woodLength,
      radius,
    });
    return buildAssembly({
      parts,
      sites,
      ...(draw === undefined ? {} : { draw }),
      totalKg: statedMass ?? shaftDefault.mass,
    });
  }
  const ballDefaults = {
    ball: { diameter: 0.0176, mass: 0.0324, material: "lead" },
    roundShot: { diameter: input.model === "twelvePounder" ? 0.1148 : 0.09093, mass: input.model === "twelvePounder" ? 5.5792 : 2.767, material: "iron" },
    grenade: { diameter: 0.08966, mass: 0.3969, material: "steel" },
    stone: { diameter: 0.0814, mass: 0.75, material: "stone" },
  }[kind]!;
  const diameter = input.diameter ?? ballDefaults.diameter;
  const radius = HALF(diameter);
  const useGravity = kind === "stone" && input.gravity !== undefined && statedMass === undefined;
  parts[kind] = {
    shape: { type: "sphere", radius },
    at: [0, radius, 0],
    material: ballDefaults.material, color: colors.ball,
    weight: useGravity
      ? { type: "density", kgPerM3: AutoMovieArchetypeMeasure.product([1000, input.gravity!]) }
      : { type: "allocated" },
  };
  sites.body = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, radius, 0], [-1, 0, 0], [0, 1, 0]),
    length: diameter,
    radius,
  });
  if (kind === "grenade" || input.fuzeRadius !== undefined) {
    const fuzeRadius = input.fuzeRadius ?? 0.015;
    const totalLength = input.length ?? AutoMovieArchetypeMeasure.sum([diameter, 0.06]);
    parts.fuze = {
      shape: { type: "tube", stations: [{ y: 0, outer: fuzeRadius }, { y: AutoMovieArchetypeMeasure.difference(totalLength, diameter), outer: fuzeRadius }] },
      at: [0, diameter, 0],
      material: "composite", color: colors.fuze, weight: { type: "drawing" },
    };
  }
  return buildAssembly({
    parts,
    sites,
    ...(useGravity ? {} : { totalKg: statedMass ?? ballDefaults.mass }),
  });
}