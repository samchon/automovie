import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a hand bow or crossbow with bending limbs, moving string nock, grip and trigger controls. */
export function declareBowPart(input: {
  readonly kind?: "longbow" | "recurve" | "horseBow" | "crossbow";
  readonly spanning?: "cranequin" | "stirrup";
  readonly length?: Measure;
  readonly drawTravel?: Measure;
  readonly triggerTravel?: Measure;
  readonly limbFlex?: Measure;
  readonly kg?: Measure;
  readonly material?: string;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "longbow";
  const crossbow: boolean = kind === "crossbow";
  const cranequin: boolean = crossbow && (input.spanning ?? "cranequin") === "cranequin";
  const length = input.length ?? (crossbow ? 0.85 : 1.8);
  const drawTravel = input.drawTravel ?? (crossbow ? 0.28 : 0.55);
  const triggerTravel = input.triggerTravel ?? 0.01;
  const material = input.material ?? "wood";
  const parts: Record<string, Part> = {};
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {};
  const partSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  const bends: NonNullable<IAutoMoviePartAssembly["bends"]>[number][] = [];
  if (!crossbow) {
    const half = AutoMovieArchetypeMeasure.product([0.5, length]);
    const gripLength = 0.18;
    const limbFlex = input.limbFlex ?? AutoMovieArchetypeMeasure.product([0.35, drawTravel]);
    parts.riser = {
      shape: { type: "box", width: 0.035, height: gripLength, depth: 0.04 },
      at: [0, 0, 0],
      material, color: "#8a5a2b", weight: { type: "allocated" },
    };
    for (const [name, sign] of [["upperLimb", 1], ["lowerLimb", -1]] as const) {
      const span = AutoMovieArchetypeMeasure.difference(half, AutoMovieArchetypeMeasure.product([0.5, gripLength]));
      parts[name] = {
        shape: { type: "tube", stations: [{ y: 0, outer: 0.012 }, { y: span, outer: 0.008 }] },
        frame: AutoMovieArchetypeLocalFrame.turns(
          [0, AutoMovieArchetypeMeasure.product([sign * 0.5, gripLength]), 0],
          sign > 0 ? [] : [{ axis: "x", degrees: 180 }],
        ),
        material, color: "#a8743f", weight: { type: "allocated" },
      };
      bends.push({
        form: "free",
        part: name,
        bend: {
          id: `${name}Bend`,
          about: { x: 1, y: 0, z: 0 },
          sag: limbFlex,
          longest: 0.15,
          halvings: 2,
          held: "first",
        },
      });
    }
    parts.string = {
      shape: { type: "box", width: 0.002, height: 0.002, depth: AutoMovieArchetypeMeasure.product([2, half, 0.85]) },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, 0, AutoMovieArchetypeMeasure.product([0.5, drawTravel])],
        [{ axis: "x", degrees: 90 }],
      ),
      material: "fabric", color: "#e8e1cf", weight: { type: "allocated" },
      motion: { type: "slide", range: [0, drawTravel], control: "string" },
      sites: {
        nock: AutoMovieArchetypeContact.point({
          frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        }),
      },
    };
    partSites.nock = AutoMovieArchetypePart.ref("string", "nock");
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [0, 1, 0]),
      length: gripLength,
      radius: 0.018,
    });
    sites.upperLimb = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, length]), 0], []),
    });
    sites.lowerLimb = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, length]), 0], []),
    });
  } else {
    const stockLength = length;
    parts.stock = {
      shape: { type: "box", width: 0.05, height: 0.06, depth: stockLength },
      at: [0, 0, AutoMovieArchetypeMeasure.product([0.5, stockLength])],
      material, color: "#7a5230", weight: { type: "allocated" },
    };
    parts.prod = {
      shape: { type: "box", width: 0.6, height: 0.03, depth: 0.02 },
      at: [0, 0.04, AutoMovieArchetypeMeasure.product([0.8, stockLength])],
      material, color: "#a8743f", weight: { type: "allocated" },
    };
    if (input.limbFlex !== undefined) {
      bends.push({
        form: "free",
        part: "prod",
        bend: {
          id: "prodBend",
          about: { x: 0, y: 1, z: 0 },
          sag: input.limbFlex,
          longest: 0.15,
          halvings: 2,
          held: 0.5,
        },
      });
    }
    parts.trigger = {
      shape: { type: "box", width: 0.012, height: 0.025, depth: 0.03 },
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.04, AutoMovieArchetypeMeasure.product([0.3, stockLength])], [{ axis: "x", degrees: -90 }]),
      material: "steel", color: "#55595f", weight: { type: "allocated" },
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
    };
    if (cranequin) {
      parts.crank = {
        shape: { type: "tube", stations: [{ y: 0, outer: 0.015 }, { y: 0.1, outer: 0.015 }] },
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0.05, AutoMovieArchetypeMeasure.product([0.2, stockLength])], [{ axis: "z", degrees: -90 }]),
        material: "steel", color: "#55595f", weight: { type: "allocated" },
        motion: { type: "hinge", range: [0, 1080], control: "crank" },
      };
    }
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([0.15, stockLength])], [0, -1, 0], [0, 0, 1]),
      length: 0.12,
      radius: 0.02,
    });
    sites.trigger = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.04, AutoMovieArchetypeMeasure.product([0.3, stockLength])], [0, 0, 1], [0, 1, 0]),
    });
    sites.triggerFace = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.04, AutoMovieArchetypeMeasure.product([0.3, stockLength])], [0, 0, 1], [0, 1, 0]),
    });
  }
  return buildAssembly({
    parts,
    sites,
    ...(Object.keys(partSites).length > 0 ? { partSites } : {}),
    ...(bends.length > 0 ? { bends } : {}),
    totalKg: input.kg ?? (crossbow ? 2.8 : 0.9),
  });
}
