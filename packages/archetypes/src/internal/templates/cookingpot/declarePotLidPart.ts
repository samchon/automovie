import { COOKING_POT_BUILDS } from "./COOKING_POT_BUILDS";
import { COOKING_POT_COLORS } from "./COOKING_POT_COLORS";
import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeCookingPot } from "../../../templates/props/AutoMovieArchetypeCookingPot";
import type { Measure } from "./Measure";
import { POT_WALL } from "./POT_WALL";
import { matterOf } from "./matterOf";

const LID_PLATE: number = 0.0015;

/** Declare a pot lid standing on its lip, with knob and downward `seat` site. */
export function declarePotLidPart(
  params: AutoMovieArchetypeCookingPot.ILidPartParams,
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeCookingPot.ILidBuild = COOKING_POT_BUILDS.saucepan.lid;
  const defaultColors: AutoMovieArchetypeCookingPot.IColors = COOKING_POT_COLORS.saucepan;
  const kind: AutoMovieArchetypeMatter.Kind = params.matter ?? "steel";
  const lip: Measure = params.lip ?? build.lip;
  const plateThick: Measure = params.plate ?? LID_PLATE;
  const wall: Measure = params.wall ?? POT_WALL.wall;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, params.diameter]);
  const outer: Measure = AutoMovieArchetypeMeasure.difference(
    radius,
    AutoMovieArchetypeMeasure.sum([wall, build.slack]),
  );
  const bore: Measure = AutoMovieArchetypeMeasure.difference(outer, plateThick);
  const lidColor: string = params.colors?.lid ?? defaultColors.lid;
  const knobColor: string = params.colors?.knob ?? defaultColors.knob;
  const allocated: boolean = params.kg !== undefined;
  const topY: Measure = AutoMovieArchetypeMeasure.sum([lip, plateThick]);
  const knobStemRadius: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    build.knob.neck,
    build.knob.diameter,
  ]);
  const knobRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, build.knob.diameter]);
  const knobBaseY: Measure = AutoMovieArchetypeMeasure.sum([topY, build.knob.stem]);

  const lipLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: matterOf(kind, allocated, lidColor),
    stations: [
      { y: 0, radius: outer, bore },
      { y: lip, radius: outer, bore },
    ],
  });
  const plateLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: matterOf(kind, allocated, lidColor),
      stations: [
        { y: 0, radius },
        { y: plateThick, radius },
      ],
    }),
    sites: {
      seat: {
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, -1, 0], along: [1, 0, 0] },
        surface: { type: "round", radius },
        material: kind,
      },
    },
  };
  const stemLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: matterOf("plastic", allocated, knobColor),
    stations: [
      { y: 0, radius: knobStemRadius },
      { y: build.knob.stem, radius: knobStemRadius },
    ],
  });
  const knobLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: matterOf("plastic", allocated, knobColor),
      stations: [
        { y: 0, radius: knobRadius },
        { y: build.knob.height, radius: knobRadius },
      ],
    }),
    sites: {
      lidGrip: {
        frame: {
          type: "facing",
          xyz: [0, AutoMovieArchetypeMeasure.product([0.5, build.knob.height]), 0],
          out: [0, 0, 1],
          along: [0, 1, 0],
        },
        surface: { type: "span", length: build.knob.height, radius: knobRadius },
        material: "plastic",
      },
    },
  };

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "both",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    plateMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, lip, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    stemMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, topY, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    knobMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, knobBaseY, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(params.kg === undefined ? {} : { totalKg: params.kg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      lip: AutoMovieArchetypePart.use(lipLeaf),
      plate: AutoMovieArchetypePart.use(plateLeaf),
      stem: AutoMovieArchetypePart.use(stemLeaf),
      knob: AutoMovieArchetypePart.use(knobLeaf),
    },
    joins: {
      lip: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("lip", "base"),
      ),
      plate: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "plateMount"),
        AutoMovieArchetypePart.ref("plate", "base"),
      ),
      stem: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "stemMount"),
        AutoMovieArchetypePart.ref("stem", "base"),
      ),
      knob: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "knobMount"),
        AutoMovieArchetypePart.ref("knob", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      lidGrip: AutoMovieArchetypePart.ref("knob", "lidGrip"),
      seat: AutoMovieArchetypePart.ref("plate", "seat"),
    },
  });
}
