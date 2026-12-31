import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { placedPort } from "../part-templates/placedPort";
import { roundRod } from "../part-templates/roundRod";
import { LACROSSE_CROSSE_BANDS } from "../sport-implements/LACROSSE_CROSSE_BANDS";
import { LACROSSE_CROSSE_DRAW } from "../sport-implements/LACROSSE_CROSSE_DRAW";
import { LACROSSE_CROSSE_REFERENCE } from "../sport-implements/LACROSSE_CROSSE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;

/**
 * A lacrosse crosse with an oval rim at the bottom, taut pocket strings behind it, and a round
 * shaft rising along `+Y`.
 */
export function declareLacrosseCrossePart(
  input: AutoMovieArchetypeLacrosseCrosse.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: Measure = input.length ?? bandMiddle(LACROSSE_CROSSE_BANDS.length!);
  const head: Measure = input.head ?? LACROSSE_CROSSE_REFERENCE.head;
  const width: Measure = input.width ?? LACROSSE_CROSSE_REFERENCE.width;
  const depth: Measure = input.depth ?? 0.025;
  const rim: Measure = input.rim ?? LACROSSE_CROSSE_REFERENCE.rim;
  const string: Measure = input.string ?? LACROSSE_CROSSE_REFERENCE.string;
  const pocketDepth: Measure = input.pocketDepth ?? LACROSSE_CROSSE_REFERENCE.pocketDepth;
  const ballDiameter: Measure = input.ballDiameter ?? LACROSSE_CROSSE_REFERENCE.ballDiameter;
  const massKg: Measure = input.massKg ?? 0.28;
  return declareDrawnPart<AutoMovieArchetypeLacrosseCrosse.Dimension>(LACROSSE_CROSSE_DRAW, {
    length, head, width, depth, rim, string, pocketDepth, ballDiameter, mass: massKg,
    ...(input.mesh === undefined ? {} : { meshFoot: input.meshFoot }),
  }, (size) => buildCrosse(size, input));
}

function buildCrosse(
  {
    length, head, width, depth, rim, string, pocketDepth, ballDiameter, mass, rimReach: across, ballSeat, meshFoot,
  }: Readonly<Record<AutoMovieArchetypeLacrosseCrosse.Dimension, Measure>>,
  input: AutoMovieArchetypeLacrosseCrosse.IPartParams,
): IAutoMoviePartAssembly {
  const stated: number = input.laces ?? 12;
  const { mesh } = input;
  const least = mesh === undefined ? 0 : 3;
  const laces = { dimension: "{lace.count}" };
  const colors = { ...SPORT_COLORS.lacrosseCrosse, ...input.colors };

  const middle: Measure = MEASURE.times(0.5, head);
  const up: Measure = MEASURE.less(middle, MEASURE.times(0.5, rim));
  const centre: Measure = MEASURE.plus(middle, MEASURE.times(0.5, rim));
  const throatY: Measure = MEASURE.plus(centre, up);
  const shaftRadius: Measure = MEASURE.times(0.5, depth);

  const solids: Record<string, IStandingBodies.Solid> = {
    shaft: {
      material: "composite",
      color: colors.shaft,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.less(length, throatY), shaftRadius),
      at: [0, throatY, 0],
      drawing: dressOf(SPORT_DRESSES.lacrosseCrosse, "shaft"),
    },
    rim: {
      material: "composite",
      color: colors.rim,
      weight: { type: "allocated" },
      shape: {
        type: "path",
        radius: rim,
        closed: true,
        round: true,
        points: [
          {
            center: { x: 0, y: centre },
            radii: { x: across, y: up },
            from: 90,
            to: -270,
          },
        ],
      },
    },
  };

  const sites: Record<string, IStandingBodies.ISite> = {
    pocket: {
      at: [
        0,
        MEASURE.less(middle, MEASURE.times(0.5, ballDiameter)),
        MEASURE.less(ballSeat, pocketDepth),
      ],
      surface: { type: "point" },
    },
    scoop: {
      at: [0, MEASURE.times(0.5, rim), rim],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: MEASURE.times(2, rim) },
    },
    grip: roundGrip(
      [0, MEASURE.plus(throatY, MEASURE.times(0.5, MEASURE.less(length, throatY))), 0],
      MEASURE.less(length, head),
      shaftRadius,
      SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y,
    ),
    blade: {
      at: [0, middle, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: head },
    },
  };

  const count = {
    name: "laces", value: stated, least,
    reason: "A measured pocket needs at least three ties around the rim.",
  };
  const angle = MEASURE.less(90, MEASURE.times(360, MEASURE.over({ dimension: "{lace}" }, laces)));
  const lx = MEASURE.times(across, MEASURE.cosine(angle));
  const y = MEASURE.times(up, MEASURE.sine(angle));
  const ly = MEASURE.plus(centre, y);
  const line: IStandingBodies.Solid = {
      material: "composite",
      color: colors.mesh,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: string,
        from: { part: null, offset: { x: lx, y: ly, z: 0 } },
        to: { part: null, offset: { x: 0, y: middle, z: MEASURE.times(-1, pocketDepth) } },
      },
    };

  const part = declareStandingBodies({
    base: "crosse",
    bodies: {
      crosse: {
        solids,
        sites,
        solidGroups: [{
          index: "lace",
          count,
          ...(mesh === undefined ? { solids: { "mesh{lace}": line } } : {}),
          sites: { "lace{lace}": { at: [lx, ly, 0], surface: { type: "point" } } },
        }],
      },
    },
    totalKg: mass,
  });
  if (mesh === undefined) return part;
  const wall = MEASURE.times(2, string);
  const bag = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric", color: colors.mesh, weight: { type: "allocated" },
      shape: {
        type: "loft", closed: true,
        outer: [
          { y: 0, radius: { x: across, z: up }, segments: laces },
          { y: pocketDepth, radius: meshFoot, segments: laces },
        ],
        inner: [
          { y: 0, radius: { x: MEASURE.less(across, wall), z: MEASURE.less(up, wall) }, segments: laces },
          { y: pocketDepth, radius: MEASURE.less(meshFoot, wall), segments: laces },
        ],
      },
    },
    ports: {},
    yields: { type: "sheet", along: "z", fabric: mesh.fabric, source: mesh.source },
  });
  const tie = "lace{lace}";
  return {
    ...part,
    groups: [...(part.groups ?? []), {
      index: "lace",
      count,
      atFirst: { uses: { bag: AutoMovieArchetypePart.use(bag) } },
      each: {
        childPorts: {
          bag: { [tie]: placedPort({ at: [lx, 0, y], turn: PART_FRAMES.Y_TO_POS_Z, accepts: "base" }) },
        },
        joins: { [tie]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("crosse", tie), AutoMovieArchetypePart.ref("bag", tie)) },
      },
    }],
  };
}
