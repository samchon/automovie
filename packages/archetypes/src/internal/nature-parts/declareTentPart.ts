import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { TENT_BANDS } from "../outdoor-structures/TENT_BANDS";
import { TENT_BUILD } from "../outdoor-structures/TENT_BUILD";
import { TENT_COLORS } from "../outdoor-structures/TENT_COLORS";
import { TENT_RIDGE } from "../outdoor-structures/TENT_RIDGE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { leaningFrame } from "../part-templates/leaningFrame";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";

type Measure = IStandingBodies.Measure;

/** Thickness of the cloth, metres, estimated. */
const CANVAS: number = 0.00075;

/**
 * An outer ridge tent with a vestibule at each end round an inner one, held by poles and guy
 * lines, with two flaps to each outer door.
 *
 * Every sheet is a thin panel. Low detail closes the end of the roof with one panel as wide
 * as the vestibule's far end; high detail draws the whole of it down to the eaves.
 */
export function declareTentPart(
  input: AutoMovieArchetypeTent.IPartParams = {},
): IAutoMoviePartAssembly {
  const bands = TENT_BANDS[input.kind ?? "reliefFamily"];
  const size = (name: Exclude<Size, "canvas">): Measure =>
    input[name] ?? bandMiddle(bands[name]);
  const { pole, line, reach, peg }: AutoMovieArchetypeTent.IBuild = {
    ...TENT_BUILD,
    ...input.build,
  };
  const cloth: string = input.material ?? "canvas";
  const canvas: Measure = input.canvas ?? CANVAS;
  const colors = { ...TENT_COLORS, ...input.colors };
  const inner = { color: colors.inner } as const;
  const [width, ridge, centre, wall] = [
    size("width"),
    size("ridge"),
    size("centre"),
    size("wall"),
  ];
  const [base, endWidth, door, doorWidth] = [
    size("base"),
    size("endWidth"),
    size("door"),
    size("doorWidth"),
  ];
  const [cabinWidth, cabinLength, cabinCentre, cabinWall] = [
    size("cabinWidth"),
    size("cabinLength"),
    size("cabinCentre"),
    size("cabinWall"),
  ];
  const [innerWidth, innerHeight] = [size("innerWidth"), size("innerHeight")];
  const half = (value: Measure, sign: number = 1): Measure =>
    scaled(scaled<never>(0.5, sign), value);
  const halfCanvas: Measure = half(canvas);
  const sheet = (
    shape: readonly [width: Measure, height: Measure, depth: Measure],
    at: IStandingBodies.Point,
    share: number,
    more: Partial<IStandingBodies.ISolid> = {},
  ): IStandingBodies.Solid => ({
    shape: {
      type: "box",
      width: shape[0],
      height: shape[1],
      depth: shape[2],
    },
    at,
    material: cloth,
    color: colors.outer,
    share,
    ...more,
  });
  const rod = (
    length: Measure,
    radius: number,
    at: IStandingBodies.Point,
    turn: IStandingBodies.Turn | IStandingBodies.ITurns,
    share: number,
    paint: AutoMovieArchetypeTent.Colored = "poles",
  ): IStandingBodies.Solid => ({
    shape: roundRod(length, radius),
    at,
    turn,
    material: "steel",
    color: colors[paint],
    share,
  });

  // The ridge pole touches both slopes of the roof from below.
  const bearer = difference<string>(centre, { dimension: "poleDrop" });
  const out = scaled(reach, wall);
  const run = half(difference(base, ridge));
  const drop = difference(centre, door);
  const fallen = { dimension: "hipLength" };
  const solids: Record<string, IStandingBodies.Solid> = {
    groundsheet: sheet(
      [
        difference(cabinWidth, scaled(2, canvas)),
        canvas,
        difference(cabinLength, scaled(2, canvas)),
      ],
      [0, halfCanvas, 0],
      6,
      { material: "tarp", color: colors.groundsheet },
    ),
    poleRidge: rod(
      ridge,
      pole,
      [0, bearer, half(ridge, -1)],
      PART_FRAMES.Y_TO_POS_Z,
      2,
    ),
    poleMiddle: rod(
      difference(difference(bearer, pole), canvas),
      pole,
      [0, canvas, 0],
      PART_FRAMES.IDENTITY,
      1,
    ),
  };
  // A panel of a roof falls from the ridge to one of its walls.
  const fall = (
    side: number,
    roof: "roof" | "inner",
    [wide, high, low, long]: readonly [Measure, Measure, Measure, Measure],
    share: number,
    color: string,
  ): IStandingBodies.Solid => {
    const across = half(wide);
    return sheet(
      [{ dimension: `${roof}Length` }, canvas, long],
      [scaled(scaled<never>(0.5, side), across), half(sum(high, low)), 0],
      share,
      {
        color,
        origin: [0, half(canvas, -1), 0],
        turn: turnedFrame("z", scaled(scaled<never>(-1, side), { dimension: `${roof}Pitch` })),
      },
    );
  };
  for (const [name, x] of SIDES) {
    solids[`wall${name}`] = sheet(
      [canvas, wall, ridge],
      [scaled(x, difference(half(width), halfCanvas)), half(wall), 0],
      3,
    );
    solids[`roof${name}`] = fall(x, "roof", [width, centre, wall, ridge], 5, colors.outer);
    solids[`innerWall${name}`] = sheet(
      [canvas, cabinWall, difference(cabinLength, scaled(2, canvas))],
      [scaled(x, difference(half(cabinWidth), halfCanvas)), half(cabinWall), 0],
      2,
      inner,
    );
    solids[`innerRoof${name}`] = fall(
      x,
      "inner",
      [cabinWidth, cabinCentre, cabinWall, cabinLength],
      4,
      colors.inner,
    );
    for (const [row, z] of ROWS) {
      const along = half(ridge, z);
      const stake: Measure = scaled(x, sum(half(width), out));
      solids[`peg${row}${name}`] = rod(
        peg.stands,
        peg.radius,
        [stake, 0, along],
        PART_FRAMES.IDENTITY,
        0.1,
        "pegs",
      );
      // From the top of its peg to the eaves.
      solids[`line${row}${name}`] = rod(
        { dimension: "lineLength" },
        line,
        [stake, peg.stands, along],
        leaningFrame(scaled(-90, x), { dimension: "lineLean" }),
        0.1,
        "lines",
      );
    }
  }
  const sites: Record<string, IStandingBodies.ISite> = {
    inside: {
      at: [0, canvas, 0],
      surface: { type: "rectangle", width: cabinWidth, depth: cabinLength },
    },
  };
  const bodies: Record<string, IStandingBodies.IBody> = {
    tent: { solids, sites },
  };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  for (const [end, z] of ENDS) {
    solids[`hip${end}`] = sheet(
      [endWidth, canvas, fallen],
      [0, half(sum(centre, door)), scaled(scaled<never>(0.25, z), sum(base, ridge))],
      3,
      {
        turn: turnedFrame(
          "x",
          scaled(z, { dimension: "hipPitch" }),
        ),
        drawing: roofEnd({
          near: strip(scaled(z, run), door, canvas, [width, centre, wall]),
          far: strip(0, door, canvas, [endWidth, door, door]),
          axis: {
            type: "straight",
            origin: { x: 0, y: 0, z: half(fallen, z) },
            u: { x: 1, y: 0, z: 0 },
            v: {
              x: 0,
              y: quotient(run, fallen),
              z: scaled(scaled<never>(-1, z), quotient(drop, fallen)),
            },
          },
          end: z,
        }),
      },
    );
    const gable = half(difference(cabinWidth, innerWidth));
    const back: Measure = scaled(z, difference(half(cabinLength), halfCanvas));
    solids[`innerLintel${end}`] = sheet(
      [innerWidth, difference(cabinCentre, innerHeight), canvas],
      [0, half(sum(cabinCentre, innerHeight)), back],
      0.5,
      inner,
    );
    for (const [name, x] of SIDES) {
      solids[`vestibule${end}${name}`] = sheet(
        [canvas, wall, { dimension: "sideLength" }],
        [
          scaled(scaled<never>(0.25, x), sum(width, endWidth)),
          half(wall),
          scaled(scaled<never>(0.25, z), sum(base, ridge)),
        ],
        1,
        {
          turn: turnedFrame(
            "y",
            scaled(scaled<never>(scaled<never>(-1, x), z), { dimension: "sideLean" }),
          ),
        },
      );
      solids[`jamb${end}${name}`] = sheet(
        [half(difference(endWidth, doorWidth)), door, canvas],
        [
          scaled(scaled<never>(0.25, x), sum(endWidth, doorWidth)),
          half(door),
          scaled(z, difference(half(base), halfCanvas)),
        ],
        0.1,
      );
      solids[`innerGable${end}${name}`] = sheet(
        [gable, cabinWall, canvas],
        [scaled(scaled<never>(0.25, x), sum(cabinWidth, innerWidth)), half(cabinWall), back],
        1,
        inner,
      );
      solids[`pole${end}${name}`] = rod(
        wall,
        pole,
        [
          scaled(x, difference(half(width), sum(canvas, pole))),
          0,
          scaled(z, difference(half(ridge), pole)),
        ],
        PART_FRAMES.IDENTITY,
        0.7,
      );
      // A flap lies open along the way in; a positive turn draws it across the door.
      const flap: string = `${end === "Front" ? "front" : "back"}${name}Flap`;
      const seam: Measure = scaled(z, difference(half(base), canvas));
      const leaf = half(doorWidth);
      const hem: Measure = scaled(x, sum(half(doorWidth), halfCanvas));
      bodies[flap] = {
        solids: {
          flap: sheet(
            [canvas, door, leaf],
            [hem, half(door), difference(seam, scaled(scaled<never>(0.5, z), leaf))],
            0.5,
          ),
        },
        sites: {
          [`${flap}Edge`]: {
            at: [hem, half(door), difference(seam, scaled(z, leaf))],
            turn:
              x === 1
                ? SITE_FRAMES.OUT_NEG_X_ALONG_POS_Y
                : SITE_FRAMES.OUT_POS_X_ALONG_POS_Y,
            surface: { type: "span", length: door },
          },
          // Where the cloth is sewn to its jamb, facing out of the tent.
          [`${flap}Seam`]: {
            at: [hem, half(door), seam],
            turn:
              z === 1
                ? SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y
                : SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
            surface: { type: "span", length: door },
          },
        },
      };
      joints[flap] = {
        type: "hinge",
        parent: "tent",
        child: flap,
        at: [scaled(x, half(doorWidth)), 0, seam],
        turn: x === z ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
        range: [0, 90],
      };
    }
    const lower: string = end === "Front" ? "front" : "back";
    sites[`${lower}Door`] = doorway(half(base, z), doorWidth, door);
    sites[`${lower}InnerDoor`] = doorway(
      half(cabinLength, z),
      innerWidth,
      innerHeight,
    );
  }

  const tent = declareStandingBodies({
    base: "tent",
    bodies,
    joints,
    totalKg: input.massKg ?? bandMiddle(bands.mass),
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["frontLeftFlap", "frontRightFlap"],
          ["backLeftFlap", "backRightFlap"],
          ["frontLeftFlapEdge", "frontRightFlapEdge"],
          ["backLeftFlapEdge", "backRightFlapEdge"],
          ["frontLeftFlapSeam", "frontRightFlapSeam"],
          ["backLeftFlapSeam", "backRightFlapSeam"],
        ]),
      ],
    },
  });
  return passedOn(tent, {
    bindings: {
      roofRun: half(width), roofRise: difference(centre, wall), poleRadius: pole,
      innerRun: half(cabinWidth), innerRise: difference(cabinCentre, cabinWall),
      pegOffset: out, lineRise: difference(wall, peg.stands),
      hipRun: run, hipDrop: drop, sideInset: half(difference(width, endWidth)),
    },
    draw: {
      family: "tentPanels",
      units: {
        ...TENT_RIDGE.units, roofLength: "m",
        innerRun: "m", innerRise: "m", innerLength: "m", innerPitch: "degrees",
        pegOffset: "m", lineRise: "m", lineLength: "m", lineLean: "degrees",
        hipRun: "m", hipDrop: "m", hipLength: "m", hipPitch: "degrees",
        sideInset: "m", sideLength: "m", sideLean: "degrees",
      },
      laws: {
        ...TENT_RIDGE.laws,
        roofLength: { type: "distance", offsets: ["roofRun", "roofRise"] },
        innerLength: { type: "distance", offsets: ["innerRun", "innerRise"] },
        innerPitch: { type: "inclination", rise: "innerRise", run: "innerRun" },
        lineLength: { type: "distance", offsets: ["lineRise", "pegOffset"] },
        lineLean: { type: "inclination", rise: "pegOffset", run: "lineRise" },
        hipLength: { type: "distance", offsets: ["hipRun", "hipDrop"] },
        hipPitch: { type: "inclination", rise: "hipDrop", run: "hipRun" },
        sideLength: { type: "distance", offsets: ["hipRun", "sideInset"] },
        sideLean: { type: "inclination", rise: "sideInset", run: "hipRun" },
      },
    },
  });
}

type Size = Exclude<AutoMovieArchetypeTent.Size, "mass">;

/**
 * The upright profile of the roof's end at one station, a chevron of cloth from side to side.
 *
 * @param station Metres back from the outer door, against the model's `+Z`.
 * @param level Height of the outer door, from which the profile counts.
 */
function strip(
  station: Measure,
  level: Measure,
  canvas: Measure,
  [wide, middle, side]: readonly [Measure, Measure, Measure],
): AutoMovieArchetypeSketch.ISection {
  const point = (
    x: Measure,
    y: Measure,
  ): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
    point: [x, difference(y, level)],
    corner: true,
  });
  const across = scaled(0.5, wide);
  const other = scaled(-0.5, wide);
  return AutoMovieArchetypeSketch.section<string>(station, [
    point(across, side),
    point(across, sum(side, canvas)),
    point(0, sum(middle, canvas)),
    point(other, sum(side, canvas)),
    point(other, side),
    point(0, middle),
  ]);
}

/** The whole end of a roof, in the turned axes of the panel that stands for it. */
function roofEnd(input: {
  near: AutoMovieArchetypeSketch.ISection;
  far: AutoMovieArchetypeSketch.ISection;
  axis: Parameters<typeof AutoMovieArchetypeSketch.loft<string>>[1];
  end: number;
}): IStandingBodies.ISolid["drawing"] {
  const { near, far, axis, end } = input;
  return AutoMovieArchetypeSketch.loft<string>(end === 1 ? [far, near] : [near, far], axis);
}

/** The way through an open door, from the middle of its sill. */
function doorway(
  z: Measure,
  width: Measure,
  height: Measure,
): IStandingBodies.ISite {
  return {
    at: [0, 0, z],
    surface: { type: "span", length: width },
    width,
    height,
  };
}

const SIDES = [
  ["Left", 1],
  ["Right", -1],
] as const;
const ENDS = [
  ["Front", 1],
  ["Back", -1],
] as const;
const ROWS = [
  ["Front", 1],
  ["Middle", 0],
  ["Back", -1],
] as const;
