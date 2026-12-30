import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { ARMOUR_BUILD } from "./ARMOUR_BUILD";
import { ARMOUR_COLORS } from "./ARMOUR_COLORS";
import { ARMOUR_DRESS } from "./ARMOUR_DRESS";
import { ARMOUR_UNITS } from "./ARMOUR_UNITS";
import type { IArmourShell } from "./IArmourShell";
import { armourBone } from "./armourBone";
import { armourLaws } from "./armourLaws";
import { armourMeasures } from "./armourMeasures";
import { declareBrimmedHelmet } from "./declareBrimmedHelmet";
import { declareGauntlet } from "./declareGauntlet";
import { declareHelmet } from "./declareHelmet";
import { declareLimbGuard } from "./declareLimbGuard";
import { declareTorsoArmour } from "./declareTorsoArmour";
import { drawGauntlet } from "./drawGauntlet";

/**
 * A piece of armour from its form, with the sizes of a read piece, of its author or
 * of the wearer it is fitted to.
 *
 * A fitted piece keeps the mass of its record, and of the record's sizes only those
 * that the wearer does not give.
 */
export function declareWornArmour(
  form: Form,
  params: AutoMovieArchetypeArmour.IPieceParams,
  { name, model, models, bands }: IRecords,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  // A piece whose author names no side is made for the left.
  const { location, wearer, measure, id, frame, side = "left", glance } = params;
  const build: Build = { ...ARMOUR_BUILD, ...params.build };
  const colors: Colors = { ...ARMOUR_COLORS, ...params.colors };
  const fitted: boolean = wearer !== undefined || measure !== undefined;
  const names = fitted ? armourMeasures(form) : [];
  const laws = armourLaws(form, fitted, build);
  const recorded = RECORDED.filter((key) => laws[key] === undefined);
  const { sites = [], ...made } = shell(
    form,
    fitted,
    build,
    colors,
    side === "right",
    Object.keys(models ?? {}),
  );
  const headed: boolean = form.shell === "dome" || form.shell === "brimmed";
  /** What a record leaves to the author. */
  const missing = (
    record: AutoMovieArchetypeArmour.RecordSizes,
  ): Limits =>
    limited(recorded.filter((key) => record[key] === undefined));
  const piece: IAutoMovieModelDeclaration<Affordance, Dimension> = {
    type: "model",
    location,
    id: id ?? "armour",
    name: name ?? "armour",
    draw: {
      family: "armour",
      units: ARMOUR_UNITS,
      seed,
      fixed: {
        width: params.width, height: params.height, depth: params.depth,
        mass: params.mass, thickness: params.thickness, pad: params.pad,
        ...(measure === undefined ? {} : Object.fromEntries(names.map((key) => [key, measure[key]]))),
        ...(form.shell === "dome" ? { rimAngle: build.rim } : {}),
      },
      ...(wearer === undefined ? {} : {
        wearer: Object.fromEntries(names.map((key) => [key, key])),
      }),
      choices: models === undefined ? undefined : {
        model: {
          value: model,
          options: Object.fromEntries(
            Object.entries(models).map(
              ([option, record]): [string, IAutoMovieModelOption<Dimension>] => [
                option,
                {
                  figures: Object.fromEntries(
                    recorded.flatMap((key) => {
                      const value = record[key];
                      return typeof value === "number" ? [[key, value] as const] : [];
                    }),
                  ),
                  ...(typeof record.mass === "object" && {
                    laws: { mass: record.mass },
                  }),
                  limits: missing(record),
                },
              ],
            ),
          ),
        },
      },
      bands,
      limits: {
        thickness: authoredLimit("m", "The wall has a thickness."),
        ...(headed && fitted
          ? { pad: authoredLimit<Dimension>("m", "The lining has a thickness.") }
          : {}),
        ...(measure === undefined ? {} : limited(names)),
        ...(models === undefined ? missing({}) : {}),
      },
      laws,
    },
    ...(wearer === undefined ? {} : {
      attachment: {
        wearer,
        target: "joint" as const,
        id: armourBone(form, side),
        frame: frame ?? {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    }),
    ...made,
    sites: touching([{ id: "wear", at: { part: null } }, ...sites]),
    physics: {
      mass: { dimension: "mass" }, material: "steel", rests: "steel",
      ...(glance === undefined ? {} : { outcome: { glance } }),
    },
  };
  // The rings of mail are no plates.
  return form.shell === "trunk" && form.wall === "mail"
    ? piece
    : dressModel(piece, params.detail, ARMOUR_DRESS, () =>
        form.shell === "limb" && form.segment === "hand" ? drawGauntlet() : [],
      );
}
type Affordance = AutoMovieArchetypeArmour.Affordance;
type Build = AutoMovieArchetypeArmour.IBuild;
type Colors = Readonly<Record<AutoMovieArchetypeArmour.Colored, string>>;
type Dimension = AutoMovieArchetypeArmour.Dimension;
type Form = AutoMovieArchetypeArmour.IForm;

type Limits = Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;

/** What a named piece brings beside its form. */
interface IRecords {
  name?: string;
  model?: string;
  models?: Readonly<
    Record<string, AutoMovieArchetypeArmour.RecordSizes>
  >;
  bands?: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>;
}

/** What a record states of a piece. */
const RECORDED = ["height", "width", "depth", "mass"] as const;

const limited = (keys: readonly Dimension[]): Limits =>
  Object.fromEntries(
    keys.map((key) => [
      key,
      authoredLimit<Dimension>(ARMOUR_UNITS[key], `The piece has a ${key}.`),
    ]),
  );

function shell(
  form: Form,
  fitted: boolean,
  build: Build,
  colors: Colors,
  right: boolean,
  models: readonly string[],
): IArmourShell {
  switch (form.shell) {
    case "dome":
      return declareHelmet(fitted, models, build, colors);
    case "brimmed":
      return declareBrimmedHelmet(fitted, build, colors);
    case "trunk":
      return declareTorsoArmour(
        form.wall === "mail",
        fitted,
        build,
        form.wall === "mail" ? colors.mail : colors.plate,
      );
    case "limb":
      return form.segment === "hand"
        ? declareGauntlet(fitted, right, build, colors.plate)
        : declareLimbGuard(fitted, right, build, colors.plate);
  }
}
