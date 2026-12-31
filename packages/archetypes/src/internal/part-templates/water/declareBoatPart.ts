import type { AutoMovieModelUnit, IAutoMovieModelChoice, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../../models/vehicles/water/AutoMovieArchetypeBoat";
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
import { boatFittings } from "../../watercraft-geometry/boatFittings";
import { listBoatConstraints } from "../../watercraft-geometry/listBoatConstraints";
import { referBoat } from "../../watercraft-geometry/referBoat";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { alike } from "../mechanism/alike";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { memberGroup } from "../mechanism/memberGroup";
import type { IBoatSeat } from "./IBoatSeat";
import { boatSeats } from "./boatSeats";
import { declareBoatHullPart } from "./declareBoatHullPart";
import { levelOars } from "./levelOars";
import { oarHang } from "./oarHang";
import { oarMembers } from "./oarMembers";

type Sizes = Readonly<Partial<Record<AutoMovieArchetypeBoat.PartDimension, PartMeasure>>>;

/** The sizes of a boat, with how far the oars of each side hang under level and lift from there. */
type Dimension = AutoMovieArchetypeBoat.Dimension | "leftRest" | "rightRest" | "leftLift" | "rightLift";
type Named = Readonly<Record<Dimension, PartMeasure>>;

const NAMES = (Object.keys(BOAT_RECIPE_UNITS) as AutoMovieArchetypeBoat.Dimension[]).filter(
  (name): name is AutoMovieArchetypeBoat.PartDimension => name !== "thwarts",
);

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  ...BOAT_RECIPE_UNITS,
  leftRest: "degrees",
  rightRest: "degrees",
  leftLift: "degrees",
  rightLift: "degrees",
};

/** Declare an open boat on its waterline with its bow toward `+Z`, its seats and its oars. */
export function declareBoatPart(params: AutoMovieArchetypeBoat.IPartParams): IAutoMoviePartAssembly {
  const form: IBoatForm = params.kind === "own" ? params.form : BOAT_FORMS[params.kind];
  const { drawings } = params;
  const asked: number =
    ("thwarts" in params ? params.thwarts : undefined) ?? BOAT_RECIPE_LAUNCH.thwarts;
  const oars = "oars" in params ? params.oars : undefined;
  const oared = form.rowing !== "paddles" && oars !== "none";
  const stated: Partial<Record<AutoMovieArchetypeBoat.PartDimension, PartMeasure>> = {};
  for (const name of NAMES) stated[name] = params[name];
  // The hull and its oars share the same thwart count. Only a fitted oar needs a blade,
  // loom and fittings. A sculling thwart still takes its height from the lock.
  const { thwarts: _count, ...reference } = referBoat(form);
  const { figures, model } = published(params, form);
  const defaults = boatFittings<PartMeasure>({ ...reference, ...figures }, form.rowing, oared);
  const sizes = sized<AutoMovieArchetypeBoat.PartDimension>(
    defaults,
    boatFittings<PartMeasure>(stated, form.rowing, oared),
  );
  return declareDrawnPart<Dimension>(
    {
      family: "boat",
      units: UNITS,
      choices: {
        ...(model === undefined ? {} : { model }),
        ...(oars === undefined ? {} : {
          oars: { value: oars, options: form.rowing === "paddles" ? {} : { fitted: {}, none: {} } },
        }),
      },
      laws: { ...boatFittings(BOAT_LAWS[form.rowing], form.rowing, oared), ...(oared ? HANG : {}) },
      constraints: listBoatConstraints(form, asked, oared),
    },
    sizes,
    (size) => {
      const seats = boatSeats(form.rowing, asked, size);
      if (!oared) return declareBoatHullPart(form, seats, size, drawings, asked);
      // Each assembly resolves its own indexed children, including unknown drawing targets.
      const entries = Object.entries(drawings ?? {});
      const hull = declareBoatHullPart(
        form, seats, size,
        Object.fromEntries(entries.filter(([name]) => name.startsWith("body-"))),
        asked,
      );
      return oaredBoat(
        hull, seats, size,
        Object.fromEntries(entries.filter(([name]) => !name.startsWith("body-"))),
        form.rowing === "sweeps" ? asked : undefined,
      );
    },
    [
      ...(params.kind === "own" ? (["length", "beam", "depth", "draft", "mass"] as const) : []),
      ...(params.kind === "rowboat" && params.model === "whitehall17" ? (["draft"] as const) : []),
      ...(params.kind === "own" && form.stern === "sharp" ? (["endHeight"] as const) : []),
      ...(params.kind === "own" && form.rowing === "paddles" ? (["seatHeight"] as const) : []),
      ...(oared ? (["bladeLength", "bladeWidth"] as const) : []),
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
  drawings: AutoMovieArchetypeBoat.IPartParams["drawings"],
  count?: number,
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
          pivot: [times(times(0.5, sign), size.beam), LOCK[side], minus(edge, size.lockAft)],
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
  const crew = { members: { body: {}, ...members }, pairs };
  const assembly = declareMechanismPart({
    ...(count === undefined ? crew : {
      members: { body: {} },
      pairs: [],
      groups: [{
        index: "bench",
        count: { name: "thwarts", value: count, least: 1, reason: "A crew with sweeps sits on a thwart." },
        each: memberGroup(crew),
      }],
    }),
    fixtures: {
      hull: {
        part: hull,
        by: { at: [0, 0, 0] },
        sites: alike(hull.sites),
        ports: alike(hull.sites),
      },
    },
    // Stepped locks put the oars at different heights and blade inclinations.
    drawings,
  });
  return levelOars(count === undefined ? assembly : { ...assembly, forwardGroups: ["hull"] }, size.lockStep);
}

/** Reference layups for unseeded parts. Each is a member of that hull's own catalogue. */
const LAYUP = {
  prospector16: "tuffStuffExpedition",
  discovery169: "polyethylene",
  spiritII: "superLite",
  minnesotaII: "superLite",
} as const satisfies { [K in keyof typeof BOAT_MODELS.canoe]: keyof (typeof BOAT_MODELS.canoe)[K]["layups"] };

/** Give the compiler the hull choice and only that hull's layup options. */
function published(params: AutoMovieArchetypeBoat.IPartParams, form: IBoatForm): {
  figures: Sizes;
  model?: IAutoMovieModelChoice<Dimension>;
} {
  switch (params.kind) {
    case "rowboat":
      return {
        figures: middled<AutoMovieArchetypeBoat.PartDimension>(BOAT_BANDS.rowboat),
        model: {
          value: params.model ?? "whitehallSkiff",
          options: Object.fromEntries(Object.entries(BOAT_MODELS.rowboat).map(
            ([name, { bladeLength: _length, bladeWidth: _width, ...figures }]) => [name, { figures }],
          )),
        },
      };
    case "canoe": {
      const hulls = Object.keys(BOAT_MODELS.canoe) as (keyof typeof BOAT_MODELS.canoe)[];
      return {
        figures: middled<AutoMovieArchetypeBoat.PartDimension>(BOAT_BANDS.canoe),
        model: {
          value: params.model ?? "discovery169",
          options: Object.fromEntries(hulls.map((name) => {
            const { layups, ...figures } = BOAT_MODELS.canoe[name];
            const layup = {
              value: params.layup ?? LAYUP[name],
              options: Object.fromEntries(Object.entries(layups).map(([key, mass]) => [key, { figures: { mass } }])),
            };
            return [name, { figures, choices: { layup } }];
          })),
        },
      };
    }
    case "launch":
      return { figures: middled<AutoMovieArchetypeBoat.PartDimension>(BOAT_BANDS.launch) };
    case "own":
      return { figures: form.rowing === "sculls" ? middled<AutoMovieArchetypeBoat.PartDimension>(BOAT_BLADE_BANDS) : {} };
  }
}
