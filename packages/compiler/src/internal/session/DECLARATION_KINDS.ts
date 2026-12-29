import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { DeclarationKinds } from "../records/inputs/DeclarationKinds";
import type { IDeclarationKind } from "../records/inputs/IDeclarationKind";
import type { IDeclarationRows } from "../records/inputs/IDeclarationRows";
import type { IRowChoice } from "../records/inputs/IRowChoice";

const OPTION: IRowChoice = {
  field: "when",
  variable: "axis",
  admits: "option",
};
const PRESENCE: IRowChoice = {
  field: "when",
  variable: "figure",
  admits: "positive",
};

/** Each occurrence owns its inline layout, even when many children reuse the same plan. */
const SPACE: IDeclarationRows = {
  rows: {
    children: {
      type: "space",
      nameField: "name",
      rows: {
        get space(): IDeclarationRows { return SPACE; },
        repeat: {
          rows: {
            byKey: {
              keyed: {
                type: "space-member",
                fields: { rows: { get space(): IDeclarationRows { return SPACE; } } },
              },
            },
          },
        },
      },
    },
  },
};

const KINDS: { readonly [Type in IAutoMovieDeclaration["type"]]: IStatedKind<Type> } = {
  model: {
    durability: 2,
    rows: {
      parts: { type: "part", choice: OPTION },
      materials: null,
      images: null,
      mirrors: null,
      unknowns: null,
      joints: null,
      bends: null,
      formings: null,
      sites: null,
      lights: null,
      lines: null,
      fragments: null,
    },
  },
  "supplied-model": {
    space: "model",
    durability: 2,
    rows: { source: { rows: { model: { rows: { parts: { type: "part" } } } } } },
  },
  "part-model": { durability: 2, rows: {} },
  human: { durability: 2, rows: { branches: null } },
  skin: { durability: 2, rows: {} },
  garment: {
    durability: 2,
    rows: {
      figures: { type: "figure" },
      unknowns: { type: "unknown" },
      pieces: {
        type: "piece",
        rows: {
          points: { type: "point", choice: PRESENCE },
          runs: {
            type: "run",
            choice: PRESENCE,
            rows: { notches: { type: "notch" } },
          },
          innerDarts: { type: "inner-dart", choice: PRESENCE },
          openings: { type: "opening", choice: PRESENCE },
        },
      },
      seams: { type: "seam" },
      overlays: { type: "overlay", choice: PRESENCE },
      folds: { type: "fold", choice: PRESENCE },
      closures: { type: "closure" },
      sites: { type: "site", choice: PRESENCE },
      solids: { type: "solid", choice: PRESENCE },
    },
  },
  dressing: { durability: 2, rows: { layers: { type: "layer" } } },
  environment: {
    durability: 1,
    rows: {
      space: SPACE,
      entries: { type: ["place", "connect"], choice: OPTION },
      controlLimits: null,
      sights: null,
      openings: null,
      links: null,
      lightSets: { type: "light-set" },
    },
  },
  rig: {
    durability: 2,
    rows: {
      links: null,
      joints: null,
      channels: null,
      couplings: null,
      shares: null,
      sites: null,
      ends: null,
      carriers: null,
      symmetries: null,
      loose: null,
      materials: null,
      relations: null,
      landmarks: { type: "landmarks" },
      sounds: null,
      habits: null,
    },
  },
  staging: { durability: 0, rows: { bodies: null, statements: null } },
  scene: { durability: 0, rows: { media: null } },
  shot: {
    durability: 0,
    rows: {
      subjects: { type: "region" },
      events: { type: "event" },
      editorialMarkers: null,
      flames: null,
      fonts: null,
    },
  },
  sequence: {
    durability: 0,
    rows: {
      entries: { type: ["play", "gap"] },
      layers: { type: "layer", rows: { clips: { type: "clip" } } },
    },
  },
};

/** The kinds of declaration of the compiler. A new kind states here what it is made of. */
export const DECLARATION_KINDS: DeclarationKinds = new Map(
  Object.entries(KINDS),
);

/** A kind that says of each of its lists with named rows what they are, or `null`. */
type IStatedKind<Type extends IAutoMovieDeclaration["type"]> = IDeclarationKind & {
  readonly rows: Readonly<Record<
    NamedLists<Extract<IAutoMovieDeclaration, { readonly type: Type }>>,
    IDeclarationRows | null
  >>;
};

/** The fields that hold rows with a name. */
type NamedLists<Declaration> = Declaration extends unknown
  ? { [Field in keyof Declaration]-?: NonNullable<Declaration[Field]> extends readonly (infer Row)[]
      ? Extract<Row, { readonly id: string }> extends never ? never : Field
      : never }[keyof Declaration]
  : never;
