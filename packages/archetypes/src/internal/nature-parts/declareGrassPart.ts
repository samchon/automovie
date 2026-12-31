import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { bearingPoint } from "../part-templates/bearingPoint";
import { layBody } from "../part-templates/layBody";
import { placedPort } from "../part-templates/placedPort";
import { leaningFrame } from "../part-templates/leaningFrame";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { roundRod } from "../part-templates/roundRod";
import { GRASS_BANDS } from "../plant-geometry/GRASS_BANDS";
import { GRASS_COLORS } from "../plant-geometry/GRASS_COLORS";
import { GRASS_PROPORTIONS } from "../plant-geometry/GRASS_PROPORTIONS";
import { GRASS_UNITS } from "../plant-geometry/GRASS_UNITS";
import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { kiteOutline } from "./kiteOutline";

type Dimension = AutoMovieArchetypeGrass.Dimension | "reach" | "culm" | "fan";

/**
 * Blades that lean out from the crown's edge and culms that fan from inside it to the clump's
 * height and width, each on its own hinge at the ground.
 */
export function declareGrassPart(
  input: AutoMovieArchetypeGrass.IPartParams = {},
): IAutoMoviePartAssembly {
  const form: AutoMovieArchetypeGrass.IForm = {
    ...GRASS_PROPORTIONS,
    ...input.form,
  };
  return declareDrawnPart<Dimension>(
    {
      family: "grass",
      units: { ...GRASS_UNITS, reach: "m", culm: "m", fan: "degrees" },
      laws: {
        // The foot lies halfway out in the crown. The tip is over the clump's edge.
        reach: { operator: "*", left: difference<Dimension>(0.5, scaled(0.25, form.crown)), right: { dimension: "width" } },
        culm: { type: "distance", offsets: ["reach", "height"] },
        fan: { type: "inclination", rise: "reach", run: "height" },
      },
    },
    {
      height: input.height ?? bandMiddle(GRASS_BANDS.height),
      width: input.width ?? bandMiddle(GRASS_BANDS.width),
      blade: input.blade ?? bandMiddle(GRASS_BANDS.blade),
      bladeWidth: input.bladeWidth ?? bandMiddle(GRASS_BANDS.bladeWidth),
      mass: input.massKg ?? bandMiddle(GRASS_BANDS.mass),
    },
    (size) => build(input, form, size),
  );
}

function build(
  input: AutoMovieArchetypeGrass.IPartParams,
  form: AutoMovieArchetypeGrass.IForm,
  { height, width, blade, bladeWidth, culm, fan, mass }: Readonly<Record<Dimension, IStandingBodies.Measure>>,
): IAutoMoviePartAssembly {
  const material: string = input.material ?? "plant";
  const colors = { ...GRASS_COLORS, ...input.colors };
  const crown = scaled(form.crown, scaled(0.5, width));
  // A culm stands halfway out in the crown and ends over the edge of the clump.
  const foot = scaled(0.5, crown);
  // The blades stand half a step round from the first culm's bearing.
  const azimuth: IStandingBodies.Measure = {
    operator: "/",
    left: sum<string>(scaled({ dimension: "{blade}" }, 360), 180),
    right: { dimension: "{blade.count}" },
  };
  const base = bearingPoint(azimuth, crown, 0);
  const blades = lean("blade{blade}", base, {
    solids: {
      blade: {
        shape: { type: "box", width: bladeWidth, height: blade, depth: form.bladeThickness },
        origin: [0, scaled(-0.5, blade), 0],
        at: base,
        turn: leaningFrame(azimuth, form.bladeLean),
        material,
        color: colors.blade,
        share: 1,
        drawing: kiteOutline(blade, bladeWidth, form.bladeThickness, 0, "base"),
      },
    },
  });
  const bearing = sum<string>(form.culmBearing, {
    operator: "/",
    left: scaled({ dimension: "{culm}" }, 360),
    right: { dimension: "{culm.count}" },
  });
  const at = bearingPoint(bearing, foot, 0);
  const turn = leaningFrame(bearing, fan);
  const bare = difference(culm, scaled(form.raceme, culm));
  const stalk = lean("culm{culm}", at, {
    solids: {
      culm: {
        shape: roundRod(bare, form.culmRadius),
        at,
        turn,
        material,
        color: colors.culm,
        share: 4,
      },
      raceme: {
        shape: roundRod(scaled(form.raceme, culm), form.racemeRadius),
        origin: [0, scaled(-1, bare), 0],
        at,
        turn,
        material,
        color: colors.raceme,
        share: 2,
      },
    },
    ports: {
      "culm{culm}Tip": { at: bearingPoint(bearing, scaled(0.5, width), height) },
    },
  });
  // A stated mass belongs to the clump even if it is empty. The reference
  // mass belongs to the first blade or, without blades, the first culm.
  const reference = input.massKg === undefined ? { totalKg: mass } : {};
  const culms = (first: IAutoMoviePartAssembly.IGroupBody): IAutoMoviePartAssembly.IGroup => ({
    index: "culm",
    count: {
      name: "culms", value: form.culms, least: 0, most: MOST_COPIES,
      reason: "Each culm rises from the crown.",
    },
    each: stalk,
    atFirst: {
      ...first,
      ...(input.drawing && { childDrawings: { "culm{culm}/culm": input.drawing } }),
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses: { ground: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: placedPort({ accepts: "both" }) })) },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("ground", "base") },
    ...(input.massKg !== undefined && { totalKg: mass }),
    groups: [{
      index: "blade",
      count: {
        name: "blades", value: form.blades, least: 0, most: MOST_COPIES,
        reason: "Each blade rises from the crown.",
      },
      each: blades,
      atFirst: { ...reference, groups: [culms({})] },
      empty: { groups: [culms(reference)] },
    }],
  });
}

/** Each stalk and blade turns on its own hinge through the foot, parallel to +X. */
function lean(
  name: string,
  at: IStandingBodies.Point,
  body: IStandingBodies.IBody,
): IAutoMoviePartAssembly.IGroupBody {
  const pivot = `joint/${name}`;
  const turn = PART_FRAMES.Y_TO_POS_X;
  const laid = layBody(name, body, { [pivot]: placedPort({ at, turn, accepts: "base" }) });
  return {
    uses: laid.uses,
    ports: laid.ports,
    childPorts: { ground: { [pivot]: placedPort({ at, turn }) } },
    joins: {
      ...laid.joins,
      [name]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("ground", pivot), AutoMovieArchetypePart.ref(name, pivot), [-90, 90]),
    },
    controls: { [name]: { joint: name } },
  };
}
