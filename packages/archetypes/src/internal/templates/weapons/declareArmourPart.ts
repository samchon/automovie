import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartYield } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Fabric = Extract<IAutoMoviePartYield, { readonly type: "sheet" }>["fabric"];
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare one armour piece, its wear sites and kind-specific articulation controls. */
export function declareArmourPart(input: {
  readonly kind?: "openHelmet" | "closedHelmet" | "brimmedHelmet" | "cuirass" | "mail" | "gauntlet" | "vambrace" | "greave";
  readonly side?: "left" | "right";
  readonly width?: Measure;
  readonly height?: Measure;
  readonly depth?: Measure;
  readonly thickness?: Measure;
  readonly kg?: Measure;
  readonly mail?: Readonly<{ readonly wall?: Measure; readonly fabric?: Fabric; readonly source?: string }>;
  readonly colors?: Readonly<Partial<Record<"steel" | "leather" | "mail", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "openHelmet";
  const width = input.width ?? 0.24;
  const height = input.height ?? 0.28;
  const depth = input.depth ?? 0.28;
  const thickness = input.thickness ?? 0.002;
  const halfW = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const halfD = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const color = input.colors?.steel ?? "#8a8d91";
  const isHelmet: boolean = kind.endsWith("Helmet");
  const isLimb: boolean = kind === "gauntlet" || kind === "vambrace" || kind === "greave";
  const isMail: boolean = kind === "mail";
  const parts: Record<string, Part> = {
    shell: {
      shape: isHelmet
        ? { type: "dome", radii: { x: halfW, y: height, z: halfD }, wall: thickness, latitude: { from: 0, to: 90 } }
        : { type: "box", width, height, depth },
      at: isHelmet ? [0, 0, 0] : [0, halfH, 0],
      material: isMail ? "fabric" : "steel",
      color,
      hollow: isHelmet ? thickness : isMail ? (input.mail?.wall ?? thickness) : true,
      weight: { type: "allocated" },
      ...(isMail && input.mail?.fabric !== undefined
        ? { yields: { type: "sheet" as const, along: "y" as const, fabric: input.mail.fabric, source: input.mail.source ?? "mail" } }
        : {}),
    },
  };
  if (kind === "closedHelmet") {
    parts.visor = {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([0.8, width]), height: AutoMovieArchetypeMeasure.product([0.35, height]), depth: thickness },
      at: [0, AutoMovieArchetypeMeasure.product([0.45, height]), halfD],
      material: "steel", color, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 70], control: "visor" },
    };
  }
  if (kind === "brimmedHelmet") {
    parts.brim = {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, width]), height: thickness, depth: AutoMovieArchetypeMeasure.product([2, depth]) },
      at: [0, 0, 0],
      material: "steel", color, weight: { type: "allocated" },
    };
  }
  if (kind === "gauntlet") {
    parts.fingers = {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([0.7, width]), height: AutoMovieArchetypeMeasure.product([0.42, height]), depth: AutoMovieArchetypeMeasure.product([0.5, depth]) },
      at: [0, AutoMovieArchetypeMeasure.product([0.75, height]), AutoMovieArchetypeMeasure.product([0.25, depth])],
      material: "steel", color, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 90], control: "fingers" },
    };
    parts.thumb = {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([0.3, width]), height: AutoMovieArchetypeMeasure.product([0.35, height]), depth: AutoMovieArchetypeMeasure.product([0.35, depth]) },
      at: [AutoMovieArchetypeMeasure.product([0.55, width]), AutoMovieArchetypeMeasure.product([0.35, height]), AutoMovieArchetypeMeasure.product([0.15, depth])],
      material: "steel", color, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 60], control: "thumb" },
    };
  }
  const wear: Record<string, ReturnType<typeof AutoMovieArchetypeContact.point>> = {
    wear: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfH, 0], isLimb ? [-1, 0, 0] : [0, 0, 1], [0, 1, 0]),
    }),
  };
  if (isMail) {
    wear.frontYoke = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfH, halfD], [0, 0, 1], [1, 0, 0]),
    });
    wear.backYoke = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfH, AutoMovieArchetypeMeasure.product([-1, halfD])], [0, 0, -1], [1, 0, 0]),
    });
  }
  if (kind === "cuirass" || kind === "vambrace" || kind === "greave") {
    wear.open = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfH, 0], [0, 0, 1], [1, 0, 0]),
    });
  }
  if (kind === "closedHelmet") {
    wear.visor = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.45, height]), halfD], [0, 0, 1], [1, 0, 0]),
    });
  }
  return buildAssembly({
    parts,
    sites: wear,
    totalKg: input.kg ?? 2.2,
  });
}
