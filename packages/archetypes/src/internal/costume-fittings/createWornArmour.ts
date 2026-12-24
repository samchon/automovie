import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { ARMOUR_BANDS } from "./ARMOUR_BANDS";
import { ARMOUR_BUILD } from "./ARMOUR_BUILD";
import { ARMOUR_MODELS } from "./ARMOUR_MODELS";
import { ARMOUR_UNITS } from "./ARMOUR_UNITS";
import type { IArmourShell } from "./IArmourShell";
import { boneArmourArchetype } from "./boneArmourArchetype";
import { declareBrimmedHelmet } from "./declareBrimmedHelmet";
import { declareGauntlet } from "./declareGauntlet";
import { declareHelmet } from "./declareHelmet";
import { declareLimbGuard } from "./declareLimbGuard";
import { declareTorsoArmour } from "./declareTorsoArmour";

type Affordance = AutoMovieArchetypeArmour.Affordance;
type Build = AutoMovieArchetypeArmour.IBuild;
type Dimension = AutoMovieArchetypeArmour.Dimension;
type Kind = AutoMovieArchetypeArmour.Kind;
type Measure = Extract<Dimension, keyof IAutoMovieBodyMeasure>;
type Draw = IAutoMovieModelDraw<Dimension>;
type Params = Omit<AutoMovieArchetypeArmour.IKindParams<Kind>, "kind">;

const LENGTH = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Positive shell and wearer measurements in metres.",
} as const;

const MEASURES: Record<Kind, readonly Measure[]> = {
  openHelmet: ["headRadius"],
  closedHelmet: ["headRadius"],
  brimmedHelmet: ["headRadius"],
  cuirass: ["chestBreadth", "chestDepth", "shoulderHeight", "waistHeight"],
  mail: ["chestBreadth", "chestDepth"],
  gauntlet: ["forearmRadius", "hand"],
  vambrace: ["forearmRadius", "forearm"],
  greave: ["shankRadius", "shank"],
};

/** Keep the museum mass and select only the envelope dimensions the fit leaves intact. */
export function createWornArmour(
  kind: Kind,
  params: Params,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { location, wearer, measure, model, id, frame, side, glance } = params;
  const build: Build = { ...ARMOUR_BUILD, ...params.build };
  const fitted = wearer !== undefined || measure !== undefined;
  const names = fitted ? MEASURES[kind] : [];
  const helmet = kind === "openHelmet" ||
    kind === "closedHelmet" ||
    kind === "brimmedHelmet";
  const options = Object.fromEntries<IAutoMovieModelOption<Dimension>>(
    Object.entries<Partial<Record<Dimension, number>>>(ARMOUR_MODELS[kind]).map(
      ([name, record]) => [
        name,
        {
          figures: fitted
            ? {
                mass: record.mass,
                ...(kind === "mail" ? { height: record.height } : {}),
                ...(kind === "brimmedHelmet" ? { depth: record.depth } : {}),
              }
            : record,
          ...(!fitted && record.depth === undefined ? { limits: { depth: LENGTH } } : {}),
        },
      ],
    ),
  );
  return {
    type: "model",
    location,
    id: id ?? "armour",
    name: kind,
    draw: takeStatedSizes<Dimension>({
      family: "armour",
      units: ARMOUR_UNITS,
      seed,
      fixed: {
        width: params.width, height: params.height, depth: params.depth,
        mass: params.mass, thickness: params.thickness, pad: params.pad,
        ...(measure === undefined ? {} : Object.fromEntries(names.map((key) => [key, measure[key]]))),
        ...(domed(kind) ? { rimAngle: build.rim } : {}),
      },
      ...(wearer === undefined ? {} : {
        wearer: Object.fromEntries(names.map((key) => [key, key])),
      }),
      choices: { model: { value: model, options } },
      bands: ARMOUR_BANDS[kind],
      limits: {
        ...(kind === "mail" || kind === "cuirass" ? {} : { thickness: LENGTH }),
        ...(helmet && fitted ? { pad: LENGTH } : {}),
        ...(measure === undefined ? {} : Object.fromEntries(names.map((key) => [key, LENGTH]))),
      },
      laws: dimensions(kind, fitted, build),
    }),
    ...(wearer === undefined ? {} : {
      attachment: {
        wearer,
        target: "joint" as const,
        // The parameter types require the side of a worn limb piece.
        id:
          kind === "gauntlet" || kind === "vambrace" || kind === "greave"
            ? boneArmourArchetype(kind, side!)
            : boneArmourArchetype(kind),
        frame: frame ?? {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    }),
    ...shell(kind, fitted, build, side === "right"),
    sites: touching([{ id: "wear", kind: "socket", at: { part: null } }]),
    physics: {
      mass: { dimension: "mass" }, material: "steel", rests: "steel",
      ...(glance === undefined ? {} : { outcome: { glance } }),
    },
  };
}

/** Whether the piece is a dome closed down past its middle. */
function domed(kind: Kind): boolean {
  return kind === "openHelmet" || kind === "closedHelmet";
}

function dimensions(kind: Kind, fitted: boolean, build: Build): Draw["laws"] {
  const wall = { dimension: "thickness" } as const;
  const twice = { operator: "*", left: 2, right: wall } as const;
  const torso = {
    width: { operator: "+", left: { dimension: "chestBreadth" }, right: twice },
    depth: { operator: "+", left: { dimension: "chestDepth" }, right: twice },
  } as const;
  if (kind === "mail") {
    const { neck, shoulder, arm, spread } = build.torso;
    const across = { dimension: fitted ? "chestBreadth" : "width" } as const;
    const through = { dimension: fitted ? "chestDepth" : "depth" } as const;
    const wide = fitted ? 1 : spread;
    return {
      ...(fitted ? torso : {}),
      // The front and the back, the sides, and what goes over the shoulders.
      sheetWidth: {
        operator: "+",
        left: {
          operator: "+",
          left: {
            operator: "*", left: 2 * (1 - neck * shoulder) * wide, right: across,
          },
          right: { operator: "*", left: 2 * (1 - arm), right: through },
        },
        right: {
          operator: "/",
          left: {
            operator: "*",
            left: { operator: "*", left: (1 - neck) * wide, right: across },
            right: through,
          },
          right: { dimension: "height" },
        },
      },
      // Equal mass of solid sheet. Bauforumstahl EPD 2018 p. 3 supplies
      // only the reference steel density, not the shirt's weave or alloy.
      thickness: {
        source: "Bauforumstahl2018.steelSheetThickness",
        inputs: [
          { variable: "mass", dimension: "mass" },
          { variable: "width", dimension: "sheetWidth" },
          { variable: "height", dimension: "height" },
        ],
      },
    };
  }
  if (!fitted)
    return domed(kind)
      ? { crownRadius: { type: "dome-radius", height: "height", from: build.rim - 90, to: 90 } }
      : {};
  if (kind === "cuirass")
    return {
      ...torso,
      height: { operator: "-", left: { dimension: "shoulderHeight" }, right: { dimension: "waistHeight" } },
    };
  if (kind === "gauntlet" || kind === "vambrace" || kind === "greave")
    return {
      height: {
        operator: "*", left: 1,
        right: { dimension: kind === "gauntlet" ? "hand" : kind === "greave" ? "shank" : "forearm" },
      },
      width: {
        operator: "*", left: 2,
        right: {
          operator: "+", left: { dimension: kind === "greave" ? "shankRadius" : "forearmRadius" },
          right: wall,
        },
      },
      depth: { operator: "*", left: 1, right: { dimension: "width" } },
    };
  const radius = { dimension: "shellRadius" } as const;
  const diameter = { operator: "*", left: 2, right: radius } as const;
  return {
    shellRadius: {
      operator: "+", left: wall,
      right: { operator: "+", left: { dimension: "headRadius" }, right: { dimension: "pad" } },
    },
    ...(kind === "brimmedHelmet" ? {
      height: { operator: "+" as const, left: radius, right: wall },
      width: { operator: "*" as const, left: 1, right: { dimension: "depth" as const } },
    } : {
      rimDrop: { type: "projection" as const, length: "shellRadius" as const, angle: "rimAngle" as const },
      height: { operator: "+" as const, left: radius, right: { dimension: "rimDrop" as const } },
      width: diameter, depth: diameter,
    }),
  };
}

function shell(
  kind: Kind,
  fitted: boolean,
  build: Build,
  right: boolean,
): IArmourShell {
  switch (kind) {
    case "openHelmet":
    case "closedHelmet":
      return declareHelmet(fitted, kind === "closedHelmet", build);
    case "brimmedHelmet":
      return declareBrimmedHelmet(fitted, build);
    case "cuirass":
    case "mail":
      return declareTorsoArmour(kind === "mail", fitted, build);
    case "gauntlet":
      return declareGauntlet(fitted, right, build);
    case "vambrace":
    case "greave":
      return declareLimbGuard(fitted, right, build);
  }
}
