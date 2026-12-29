import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBoat as Boat } from "../../../models/vehicles/water/AutoMovieArchetypeBoat";
import { builtCount } from "../../authored-measures/builtCount";
import { difference } from "../../authored-measures/difference";
import { quantity } from "../../authored-measures/quantity";
import { sum } from "../../authored-measures/sum";
import { BOAT_BANDS } from "../../watercraft-geometry/BOAT_BANDS";
import { BOAT_BLADE_BANDS } from "../../watercraft-geometry/BOAT_BLADE_BANDS";
import { BOAT_FORMS } from "../../watercraft-geometry/BOAT_FORMS";
import { BOAT_LAWS } from "../../watercraft-geometry/BOAT_LAWS";
import { BOAT_MODELS } from "../../watercraft-geometry/BOAT_MODELS";
import { BOAT_RECIPE_LAUNCH } from "../../watercraft-geometry/BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_UNITS } from "../../watercraft-geometry/BOAT_RECIPE_UNITS";
import type { IBoatForm } from "../../watercraft-geometry/IBoatForm";
import { listBoatConstraints } from "../../watercraft-geometry/listBoatConstraints";
import { referBoat } from "../../watercraft-geometry/referBoat";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { alike } from "../mechanism/alike";
import { catalogued } from "../mechanism/catalogued";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { statedCounts } from "../statedCounts";
import type { IBoatSeat } from "./IBoatSeat";
import { boatSeats } from "./boatSeats";
import { declareBoatHullPart } from "./declareBoatHullPart";
import { oarHang } from "./oarHang";
import { oarMembers } from "./oarMembers";

type Sizes = Readonly<Partial<Record<Boat.PartDimension, PartMeasure>>>;

/** The sizes of a boat, with how far the oars of each side hang under level and lift from there. */
type Dimension = Boat.Dimension | "leftRest" | "rightRest" | "leftLift" | "rightLift";
type Named = Readonly<Record<Dimension, PartMeasure>>;

const NAMES = (Object.keys(BOAT_RECIPE_UNITS) as Boat.Dimension[]).filter(
  (name): name is Boat.PartDimension => name !== "thwarts",
);

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  ...BOAT_RECIPE_UNITS,
  leftRest: "degrees",
  rightRest: "degrees",
  leftLift: "degrees",
  rightLift: "degrees",
};

/** Declare an open boat on its waterline with its bow toward `+Z`, its seats and its oars. */
export function declareBoatPart(params: Boat.IPartParams): IAutoMoviePartAssembly {
  const form: IBoatForm = params.kind === "own" ? params.form : BOAT_FORMS[params.kind];
  const { drawings } = params;
  const asked: number =
    ("thwarts" in params ? params.thwarts : undefined) ?? BOAT_RECIPE_LAUNCH.thwarts;
  const thwarts: number = builtCount(asked, 1);
  const oared: boolean =
    form.rowing !== "paddles" && !("oars" in params && params.oars === "none");
  const stated: Partial<Record<Boat.PartDimension, PartMeasure>> = {};
  for (const name of NAMES) stated[name] = params[name];
  // The thwart count is declared once by statedCounts. Only a fitted oar needs a blade,
  // loom and fittings. A sculling thwart still takes its height from the lock.
  const { thwarts: _count, ...reference } = referBoat(form);
  const defaults = { ...reference, ...published(params, form) };
  if (!oared) {
    for (const name of [
      "bladeWidth", "lockStep", "loom", "lockBar", "lockShank", "gripDiameter",
      "bladeThickness", "bladeClear", "oarSweep",
    ] as const) delete defaults[name];
    if (form.rowing !== "sculls") delete defaults.lock;
  }
  const sizes = sized<Boat.PartDimension>(defaults, stated);
  return declareDrawnPart<Dimension>(
    {
      family: "boat",
      units: UNITS,
      laws: { ...BOAT_LAWS[form.rowing], ...(oared ? HANG : {}) },
      constraints: listBoatConstraints(form, thwarts),
    },
    sizes,
    (size) => {
      const seats = boatSeats(form.rowing, thwarts, size);
      const hull: IAutoMoviePartAssembly = declareBoatHullPart(form, seats, size, drawings);
      return statedCounts(
        oared ? oaredBoat(hull, seats, size, drawings, sizes.lockStep === 0) : hull,
        "boat",
        form.rowing === "sweeps"
          ? { thwarts: { count: asked, least: 1, reason: "A crew with sweeps sits on a thwart." } }
          : {},
      );
    },
    [
      "length",
      "beam",
      "depth",
      "draft",
      "mass",
      ...(form.stern === "sharp" ? (["endHeight"] as const) : []),
      ...(form.rowing === "paddles"
        ? (["seatHeight"] as const)
        : (["bladeLength"] as const)),
      ...(oared ? (["bladeWidth"] as const) : []),
    ],
  );
}

const own = (name: Dimension) => quantity<Dimension>(name);
const RIGHT_LOCK = sum<Dimension>(difference<Dimension>(own("depth"), own("draft")), own("lock"));

/**
 * How far the lock of each side stands over the water. One stands over the other, so that
 * overlapping handles pass each other.
 */
const LOCK = { left: sum<Dimension>(RIGHT_LOCK, own("lockStep")), right: RIGHT_LOCK };
const LEFT = oarHang<Dimension>("leftRest", LOCK.left);
const RIGHT = oarHang<Dimension>("rightRest", LOCK.right);
const HANG = {
  leftRest: LEFT.rest,
  leftLift: LEFT.lift,
  rightRest: RIGHT.rest,
  rightLift: RIGHT.lift,
};

function oaredBoat(
  hull: IAutoMoviePartAssembly,
  seats: readonly IBoatSeat[],
  size: Named,
  drawings: Boat.IPartParams["drawings"],
  level: boolean,
): IAutoMoviePartAssembly {
  const members: Record<string, IPartMember> = {};
  const pairs: (readonly [string, string])[] = [];
  for (const { edge, works } of seats) {
    if (works === undefined) continue;
    const names = (side: "left" | "right") => ({
      sweep: `${side}Oarlock${works}`,
      dip: `${side}Oar${works}`,
      feather: `${side}Feather${works}`,
      grip: `${side}Grip${works}`,
      tip: `${side}Tip${works}`,
    });
    for (const [side, sign, rise, rest, lift] of [
      ["left", 1, plus(size.lock, size.lockStep), size.leftRest, size.leftLift],
      ["right", -1, size.lock, size.rightRest, size.rightLift],
    ] as const) {
      Object.assign(
        members,
        oarMembers({
          names: names(side),
          side: sign,
          pivot: [times(0.5 * sign, size.beam), LOCK[side], minus(edge, size.lockAft)],
          size,
          lock: { bar: size.lockBar, shank: size.lockShank, rise, closed: false },
          rest,
          dip: [0, lift],
          material: "spruce",
        }),
      );
    }
    const left = names("left");
    const right = names("right");
    for (const key of Object.keys(left) as (keyof typeof left)[])
      pairs.push([left[key], right[key]]);
  }
  return declareMechanismPart({
    members: { body: {}, ...members },
    fixtures: {
      hull: {
        part: hull,
        by: { at: [0, 0, 0] },
        sites: alike(hull.sites),
        ports: alike(hull.sites),
      },
    },
    // Stepped locks put the oars at different heights and blade inclinations.
    ...(level ? { pairs } : {}),
    drawings,
  });
}

/** The published sizes of a kind, with those of its model. */
function published(params: Boat.IPartParams, form: IBoatForm): Sizes {
  switch (params.kind) {
    case "rowboat":
      return {
        ...middled<Boat.PartDimension>(BOAT_BANDS.rowboat),
        ...catalogued<Sizes>(BOAT_MODELS.rowboat, params.model),
      };
    case "canoe": {
      const { layups, ...hull } = catalogued<
        Readonly<Record<"length" | "beam" | "depth" | "endHeight", number>> &
          Readonly<{ layups: Readonly<Record<string, number>> }>
      >(BOAT_MODELS.canoe, params.model);
      return {
        ...middled<Boat.PartDimension>(BOAT_BANDS.canoe),
        ...hull,
        mass: catalogued<number>(layups, params.layup),
      };
    }
    case "launch":
      return middled<Boat.PartDimension>(BOAT_BANDS.launch);
    case "own":
      return form.rowing === "sculls" ? middled<Boat.PartDimension>(BOAT_BLADE_BANDS) : {};
  }
}
