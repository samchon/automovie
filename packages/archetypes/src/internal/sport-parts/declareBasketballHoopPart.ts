import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { BASKETBALL_HOOP_BANDS } from "../field-and-court/BASKETBALL_HOOP_BANDS";
import { BASKETBALL_HOOP_BASKET } from "../field-and-court/BASKETBALL_HOOP_BASKET";
import { COURT_COLORS } from "../field-and-court/COURT_COLORS";
import { COURT_DRESSES } from "../field-and-court/COURT_DRESSES";
import { ellipsePoints } from "../object-parts/ellipsePoints";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { roundRod } from "../part-templates/roundRod";
import { splayedFrame } from "../part-templates/splayedFrame";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

const RING_RODS: number = 16;
const DEFAULT_DROP: number = 0.15;
const DEFAULT_HOLD: number = 45;

/**
 * A basketball hoop with its backboard facing `+Z` at `z = 0`, rim bracket and 16-segment
 * ring projecting toward `+Z`, tapered net under the ring, and optional supporting pole.
 */
export function declareBasketballHoopPart(
  input: AutoMovieArchetypeBasketballHoop.IPartParams = {},
): IAutoMoviePartAssembly {
  const bandOf = (key: keyof typeof BASKETBALL_HOOP_BANDS): IStandingBodies.Measure => {
    const b = BASKETBALL_HOOP_BANDS[key]!;
    return "value" in b ? b.value : bandMiddle(b);
  };
  const width: Measure = input.width ?? bandOf("width");
  const board: Measure = input.board ?? bandOf("board");
  const thickness: Measure = input.thickness ?? bandOf("thickness");
  const height: Measure = input.height ?? bandOf("height");
  const ring: Measure = input.ring ?? bandOf("ring");
  const bar: Measure = input.bar ?? bandOf("bar");
  const offset: Measure = input.offset ?? bandOf("offset");
  const drop: Measure = input.drop ?? DEFAULT_DROP;
  const hold: Measure = input.hold ?? DEFAULT_HOLD;
  const massKg: Measure = input.massKg ?? 40;
  const basket =
    input.basket === null
      ? null
      : { ...BASKETBALL_HOOP_BASKET, ...input.basket };
  const colors = { ...COURT_COLORS.basketballHoop, ...input.colors };
  const dress = (piece: string) => dressOf(COURT_DRESSES.basketballHoop, piece);

  const rod: Measure = MEASURE.times(0.5, bar);
  const opening: Measure = MEASURE.times(0.5, ring);
  const around: Measure = MEASURE.plus(opening, rod);
  const level: Measure = MEASURE.less(height, rod);
  const reach: Measure = MEASURE.plus(offset, opening);
  const foot: Measure = MEASURE.less(height, drop);
  const middle: Measure = MEASURE.plus(foot, MEASURE.times(0.5, board));
  const under: Measure = MEASURE.less(height, bar);
  const rim = ellipsePoints("basketballRim");

  const solids: Record<string, IStandingBodies.Solid> = {
    backboard: {
      material: "composite",
      color: colors.board,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: board, depth: thickness },
      at: [0, middle, MEASURE.times(-0.5, thickness)],
      drawing: dress("backboard"),
    },
    bracket: {
      material: "steel",
      color: colors.ring,
      weight: { type: "allocated" },
      ...strutBetween([0, level, 0], [0, level, offset], rod),
      drawing: dress("bracket"),
    },
    ring: {
      material: "steel",
      color: colors.ring,
      weight: { type: "allocated" },
      shape: {
        type: "torus",
        radius: around,
        tube: rod,
        segments: RING_RODS,
        arc: { from: MEASURE.less(90, MEASURE.over(180, RING_RODS)), to: MEASURE.less(450, MEASURE.over(180, RING_RODS)) },
        radii: "face",
      },
      at: [0, level, reach],
    },
  };

  const net: Record<string, IStandingBodies.Solid> = {};
  if (basket !== null) {
    const mouthR: Measure = MEASURE.times(0.5, basket.mouth);
    net["strings"] = {
      material: "fabric",
      color: colors.net,
      weight: { type: "drawing" },
      shape: {
        type: "pattern",
        rule: {
          type: "strings", width: basket.twine, depth: basket.twine,
          panel: {
            closed: true,
            sections: [
              { y: MEASURE.times(-1, basket.length), radius: mouthR, segments: basket.loops },
              { y: 0, radius: around, segments: basket.loops },
            ],
          },
          families: [
            { along: { x: 0, y: 1 }, pitch: basket.pitch },
            { along: { x: 1, y: 0 }, pitch: basket.pitch },
          ],
        },
      },
      at: [0, under, reach],
    };
    net["net"] = {
      opacity: 0,
      material: "fabric",
      color: colors.net,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          {
            y: MEASURE.times(-1, basket.length),
            inner: MEASURE.less(mouthR, basket.twine),
            outer: mouthR,
          },
          {
            y: 0,
            inner: MEASURE.less(around, basket.twine),
            outer: around,
          },
        ],
      },
      at: [0, under, reach],
    };
  }

  if (input.pole !== undefined) {
    const pole = input.pole;
    const poleZ: Measure = MEASURE.times(-1, pole.behind);
    solids["pole"] = {
      material: "steel",
      color: colors.pole,
      weight: { type: "allocated" },
      shape: roundRod(middle, pole.radius),
      at: [0, 0, poleZ],
      drawing: dress("pole"),
    };
    solids["poleArm"] = {
      material: "steel",
      color: colors.pole,
      weight: { type: "allocated" },
      ...strutBetween([0, middle, poleZ], [0, middle, MEASURE.times(-1, thickness)], pole.radius),
    };
  }

  const gripSite = (name: string, angle: Measure): IStandingBodies.ISite => {
    const { x: forward, y: left } = rim.at(name, around, around, angle);
    return {
      at: [left, level, MEASURE.plus(reach, forward)],
      turn: splayedFrame(90, MEASURE.times(-1, angle)),
      surface: { type: "span", length: MEASURE.times(2, { dimension: "halfBar" }), radius: rod },
      holds: { turnX: { type: "open" } },
    };
  };

  const sites: Record<string, IStandingBodies.ISite> = {
    board: {
      at: [0, middle, 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: board },
    },
    rimMouth: {
      at: [0, level, reach],
      surface: { type: "round", radius: opening },
    },
    rimGrip: gripSite("front", 0),
    leftRimGrip: gripSite("left", hold),
    rightRimGrip: gripSite("right", MEASURE.times(-1, hold)),
  };

  const deg = MEASURE.times(360, MEASURE.over({ dimension: "{loop}" }, { dimension: "{loop.count}" }));
  const loop: IStandingBodies.ISite = {
    at: [MEASURE.times(around, MEASURE.sine(deg)), under, MEASURE.plus(reach, MEASURE.times(around, MEASURE.cosine(deg)))],
    turn: turnedFrame("y", deg),
    surface: { type: "point" },
  };

  const part = declareStandingBodies({
    ...(basket === null ? {
      counts: {
        hemLoops: {
          count: Number(input.hemLoops ?? false), least: 0, most: 0,
          reason: "Hem loops require a basket.",
        },
      },
    } : {}),
    base: "hoop",
    bodies: {
      hoop: {
        solids,
        sites,
        solidGroups: basket === null ? [] : [{
          index: "loop",
          count: {
            name: "loops", value: basket.loops, least: 3,
            reason: "At least three loops hold the basket.",
          },
          atFirst: net,
          ...(input.hemLoops ? { sites: { "loop{loop}": loop } } : {}),
        }],
      },
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftRimGrip", "rightRimGrip"]])],
    },
  });
  // The torus radius ends at the middle of a flat face. The corners lie farther out.
  return passedOn(rim.bind(part), {
    bindings: { faceRadius: around, halfSector: MEASURE.over(180, RING_RODS) },
    draw: {
      family: "basketballRing",
      units: { faceRadius: "m", halfSector: "degrees", cornerRadius: "m", halfBar: "m" },
      laws: {
        cornerRadius: { type: "incline", projection: "faceRadius", angle: "halfSector", axis: "along" },
        halfBar: { type: "projection", length: "cornerRadius", angle: "halfSector", axis: "across" },
      },
    },
  });
}
