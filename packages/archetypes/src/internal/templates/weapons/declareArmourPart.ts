import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartYield } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeArmour } from "../../../templates/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_LEATHER_COLOR } from "./ARMOUR_LEATHER_COLOR";
import { ARMOUR_MODELS_DATA } from "./ARMOUR_MODELS_DATA";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Fabric = Extract<IAutoMoviePartYield, { readonly type: "sheet" }>["fabric"];
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

function kindOfForm(form: AutoMovieArchetypeArmour.IForm): AutoMovieArchetypeArmour.Kind {
  if (form.shell === "trunk") return form.wall === "mail" ? "mail" : "cuirass";
  if (form.shell !== "limb") return form.shell === "dome" ? "openHelmet" : "brimmedHelmet";
  if (form.segment === "hand") return "gauntlet";
  if (form.segment === "lowerArm" || form.segment === "upperArm") return "vambrace";
  return "greave";
}

/** Declare one armour piece, its wear sites, leather lining/strap and kind-specific controls. */
export function declareArmourPart(input: {
  readonly kind?: AutoMovieArchetypeArmour.Kind;
  readonly form?: AutoMovieArchetypeArmour.IForm;
  readonly model?: string;
  readonly side?: "left" | "right";
  readonly width?: Measure;
  readonly height?: Measure;
  readonly depth?: Measure;
  readonly thickness?: Measure;
  readonly kg?: Measure;
  readonly mail?: Readonly<{ readonly wall?: Measure; readonly fabric?: Fabric; readonly source?: string }>;
  readonly build?: Partial<AutoMovieArchetypeArmour.IBuild>;
  readonly colors?: Readonly<Partial<Record<"steel" | "leather" | "mail", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeArmour.Kind =
    input.kind ?? (input.form !== undefined ? kindOfForm(input.form) : "openHelmet");
  const modelMap: Readonly<Record<string, AutoMovieArchetypeArmour.RecordSizes>> = ARMOUR_MODELS_DATA[kind];
  const record = input.model !== undefined && Object.hasOwn(modelMap, input.model)
    ? modelMap[input.model]
    : undefined;
  const width = input.width ?? record?.width ?? 0.24;
  const height = input.height ?? record?.height ?? 0.28;
  const depth = input.depth ?? (record?.depth ?? undefined) ?? 0.28;
  const thickness = input.thickness ?? 0.002;
  const halfW = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const halfD = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const sideSign = input.side === "right" ? -1 : 1;
  const isHelmet: boolean = kind.endsWith("Helmet");
  const isLimb: boolean = kind === "gauntlet" || kind === "vambrace" || kind === "greave";
  const isMail: boolean = kind === "mail";
  const color = isMail ? (input.colors?.mail ?? "#6c7076") : (input.colors?.steel ?? "#8a8d91");
  const leather = input.colors?.leather ?? ARMOUR_LEATHER_COLOR;
  const strapThick = 0.003;
  const visorProud = input.build?.visor?.proud ?? 1.06;
  const visorLift = input.build?.visor?.lift ?? 70;
  const cuirassOpen = input.build?.opening?.cuirass ?? 100;
  const limbOpen = input.build?.opening?.limb ?? 120;
  const handPalm = input.build?.hand?.palm ?? AutoMovieArchetypeMeasure.ratio(116, 193);
  const handDepth = input.build?.hand?.depth ?? 0.75;
  const handThumb = input.build?.hand?.thumb ?? AutoMovieArchetypeMeasure.ratio(1, 3);
  const fingerBend = input.build?.hand?.fingerBend ?? 90;
  const thumbBend = input.build?.hand?.thumbBend ?? 60;
  const brimScale = input.build?.crown ?? 0.375;
  const rimLatitude = input.build?.rim ?? 45;
  const domeTop = 90;
  const domeFrom = input.build?.rim !== undefined ? AutoMovieArchetypeMeasure.difference(45, rimLatitude) : 0;
  const parts: Record<string, Part> = {
    shell: {
      shape: isHelmet
        ? { type: "dome", radii: { x: halfW, y: height, z: halfD }, wall: thickness, latitude: { from: domeFrom, to: domeTop } }
        : { type: "box", width, height, depth },
      at: isHelmet ? [0, 0, 0] : [0, halfH, 0],
      material: isMail ? "fabric" : "steel",
      color,
      ...(isHelmet ? {} : { hollow: isMail ? (input.mail?.wall ?? thickness) : thickness }),
      weight: { type: "allocated" },
      ...(isMail && input.mail?.fabric !== undefined
        ? { yields: { type: "sheet" as const, along: "y" as const, fabric: input.mail.fabric, source: input.mail.source ?? "mail" } }
        : {}),
    },
    ...(isLimb
      ? {
          strap: {
            shape: { type: "box", width: AutoMovieArchetypeMeasure.sum([width, strapThick]), height: 0.025, depth: strapThick },
            at: [0, halfH, AutoMovieArchetypeMeasure.product([-1, halfD])],
            material: "leather",
            color: leather,
            weight: { type: "drawing" },
          },
        }
      : {
          lining: {
            shape: isHelmet
              ? {
                  type: "dome",
                  radii: {
                    x: AutoMovieArchetypeMeasure.difference(halfW, thickness),
                    y: AutoMovieArchetypeMeasure.difference(height, thickness),
                    z: AutoMovieArchetypeMeasure.difference(halfD, thickness),
                  },
                  wall: strapThick,
                  latitude: { from: domeFrom, to: domeTop },
                }
              : {
                  type: "box",
                  width: AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, thickness])),
                  height: AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([2, thickness])),
                  depth: AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([2, thickness])),
                },
            at: isHelmet ? [0, 0, 0] : [0, halfH, 0],
            material: "leather",
            color: leather,
            weight: { type: "drawing" },
          },
        }),
  };
  if (kind === "closedHelmet") {
    parts.visor = {
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.product([0.8, visorProud, width]),
        height: AutoMovieArchetypeMeasure.product([0.35, height]),
        depth: thickness,
      },
      at: [0, AutoMovieArchetypeMeasure.product([0.45, height]), AutoMovieArchetypeMeasure.product([visorProud, halfD])],
      material: "steel", color, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, visorLift], control: "visor" },
    };
  }
  if (kind === "brimmedHelmet") {
    const brimFactor = AutoMovieArchetypeMeasure.sum([1.25, AutoMovieArchetypeMeasure.product([2, brimScale])]);
    parts.brim = {
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.product([brimFactor, width]),
        height: thickness,
        depth: AutoMovieArchetypeMeasure.product([brimFactor, depth]),
      },
      at: [0, 0, 0],
      material: "steel", color, weight: { type: "allocated" },
    };
  }
  if (kind === "cuirass" || kind === "vambrace" || kind === "greave") {
    parts.openingPlate = {
      shape: { type: "box", width, height, depth: AutoMovieArchetypeMeasure.product([0.5, depth]) },
      at: [0, halfH, AutoMovieArchetypeMeasure.product([0.25, depth])],
      material: "steel", color, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, kind === "cuirass" ? cuirassOpen : limbOpen], control: "open" },
    };
  }
  if (kind === "gauntlet") {
    parts.fingers = {
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.product([0.7, width]),
        height: AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, handPalm), height]),
        depth: AutoMovieArchetypeMeasure.product([handDepth, halfD]),
      },
      at: [0, AutoMovieArchetypeMeasure.product([0.75, height]), AutoMovieArchetypeMeasure.product([0.25, depth])],
      material: "steel", color, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, fingerBend], control: "fingers" },
    };
    parts.thumb = {
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.product([0.3, width]),
        height: AutoMovieArchetypeMeasure.product([handThumb, height]),
        depth: AutoMovieArchetypeMeasure.product([0.35, depth]),
      },
      at: [AutoMovieArchetypeMeasure.product([0.55, sideSign, width]), AutoMovieArchetypeMeasure.product([0.35, height]), AutoMovieArchetypeMeasure.product([0.15, depth])],
      material: "steel", color, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, thumbBend], control: "thumb" },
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
    totalKg: input.kg ?? record?.mass ?? 2.2,
  });
}
