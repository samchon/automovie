import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBoat as Boat } from "../../../models/vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_BANDS } from "../../watercraft-geometry/BOAT_BANDS";
import { BOAT_BLADE_BANDS } from "../../watercraft-geometry/BOAT_BLADE_BANDS";
import { BOAT_FORMS } from "../../watercraft-geometry/BOAT_FORMS";
import { BOAT_LAWS } from "../../watercraft-geometry/BOAT_LAWS";
import { BOAT_MODELS } from "../../watercraft-geometry/BOAT_MODELS";
import { BOAT_RECIPE_LAUNCH } from "../../watercraft-geometry/BOAT_RECIPE_LAUNCH";
import { BOAT_RECIPE_UNITS } from "../../watercraft-geometry/BOAT_RECIPE_UNITS";
import type { IBoatForm } from "../../watercraft-geometry/IBoatForm";
import { referBoat } from "../../watercraft-geometry/referBoat";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { alike } from "../mechanism/alike";
import { awaited } from "../mechanism/awaited";
import { catalogued } from "../mechanism/catalogued";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { lawful } from "../mechanism/lawful";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { boatSeats } from "./boatSeats";
import { declareBoatHullPart } from "./declareBoatHullPart";
import { oarAngle } from "./oarAngle";
import { oarMembers } from "./oarMembers";

type Sizes = Readonly<Partial<Record<Boat.PartDimension, PartMeasure>>>;

const NAMES = (Object.keys(BOAT_RECIPE_UNITS) as Boat.Dimension[]).filter(
  (name): name is Boat.PartDimension => name !== "thwarts",
);

/** Declare an open boat on its waterline with its bow toward `+Z`, its seats and its oars. */
export function declareBoatPart(params: Boat.IPartParams): IAutoMoviePartAssembly {
  const form: IBoatForm = params.kind === "own" ? params.form : BOAT_FORMS[params.kind];
  const stated: Partial<Record<Boat.PartDimension, PartMeasure>> = {};
  for (const name of NAMES) stated[name] = params[name];
  const size: Readonly<Record<Boat.PartDimension, PartMeasure>> = awaited<Boat.PartDimension>(
    NAMES,
    lawful<Boat.Dimension>(
      sized<Boat.PartDimension>({ ...referBoat(form), ...published(params, form) }, stated),
      BOAT_LAWS[form.rowing],
    ),
  );
  const { drawings, oars = "fitted", thwarts = BOAT_RECIPE_LAUNCH.thwarts } = params;
  const seats = boatSeats(form.rowing, thwarts, size);
  const hull: IAutoMoviePartAssembly = declareBoatHullPart(form, seats, size, drawings);
  if (form.rowing === "paddles" || oars === "none") return hull;
  const gunwale: PartMeasure = minus(size.depth, size.draft);
  const half: PartMeasure = times(0.5, size.bladeWidth);
  const outboard: PartMeasure = minus(size.oarLength, size.oarInboard);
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
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      // One lock stands over the other, so that overlapping handles pass each other.
      const rise: PartMeasure = sign > 0 ? plus(size.lock, size.lockStep) : size.lock;
      const height: PartMeasure = plus(gunwale, rise);
      // The upper corner of the blade by the loom lies in the water's surface.
      const rest: PartMeasure = oarAngle(minus(outboard, size.bladeLength), half, height);
      Object.assign(
        members,
        oarMembers({
          names: names(side),
          side: sign,
          pivot: [times(0.5 * sign, size.beam), height, minus(edge, size.lockAft)],
          size,
          lock: { bar: size.lockBar, shank: size.lockShank, rise, closed: false },
          rest,
          // It lifts until the blade's lower outer corner stands clear.
          dip: [
            0,
            minus(rest, oarAngle(outboard, times(-1, half), minus(height, size.bladeClear))),
          ],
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
    pairs,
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
