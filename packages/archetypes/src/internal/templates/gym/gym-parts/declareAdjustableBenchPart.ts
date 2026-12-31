import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";

import type { AutoMovieArchetypeBench } from "../../../../templates/gym/AutoMovieArchetypeBench";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { strutBetween } from "../part-templates/strutBetween";
import { zeroOrMore } from "../part-templates/zeroOrMore";
import { dressOf } from "../sport-parts/dressOf";
import { sideEdge } from "./sideEdge";

type Measure = IStandingBodies.Measure;

const SEAT = { axis: "seatTravel", fixed: "fixed", moving: "tilting" } as const;

/**
 * A back pad and a seat pad, each turning on an axle of its own, over a base of two feet and a
 * spine.
 *
 * The axles run under the pads and end in two side arms beside them. A yoke on the one post
 * carries the arms on two risers. It lies below the circle that the inner corner of either pad
 * turns through.
 */
export function declareAdjustableBenchPart(
  input: AutoMovieArchetypeBench.IAdjustablePartParams,
): IAutoMoviePartAssembly {
  const { roller, padMaterial, frameMaterial, colors, squeeze, ...sizes } = input;
  const units = {
    back: "m", seat: "m", width: "m", height: "m", pad: "m", gap: "m",
    axle: "m", tube: "m", front: "m", rear: "m", frontFoot: "m", rearFoot: "m",
    backInset: "m", seatInset: "m", incline: "degrees", decline: "degrees", tilt: "degrees",
    padKg: "kg", massKg: "kg", drop: "m", backSweep: "m", seatSweep: "m",
    rollerLength: "m", rollerDiameter: "m", rollerHeight: "m", rollerReach: "m",
  } as const;
  const draw = AutoMovieArchetypeDraw.draw<keyof typeof units>({
    family: "adjustableBench",
    units,
    unseeded: "midpoint",
    choices: {
      [SEAT.axis]: zeroOrMore<keyof typeof units>(
        "tilt", "degrees", { zero: SEAT.fixed, more: SEAT.moving },
        "Zero tilt fixes the seat to its axle.",
      ),
    },
    laws: {
      drop: {
        operator: "+", left: { dimension: "pad" },
        right: { operator: "*", left: 0.5, right: { dimension: "axle" } },
      },
      backSweep: { type: "distance", offsets: ["backInset", "drop"] },
      seatSweep: { type: "distance", offsets: ["seatInset", "drop"] },
    },
  });
  const stated: Readonly<Partial<Record<keyof typeof units, Measure>>> = {
    ...sizes,
    ...(roller && {
      rollerHeight: roller.height, rollerReach: roller.reach,
      rollerLength: roller.length, rollerDiameter: roller.diameter,
    }),
  };
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const name of Object.keys(units) as (keyof typeof units)[]) {
    const value = stated[name];
    if (value !== undefined) bindings[name] = value;
  }
  const size: Record<keyof typeof units, Measure> = {
    back: { dimension: "back" }, seat: { dimension: "seat" }, width: { dimension: "width" },
    height: { dimension: "height" }, pad: { dimension: "pad" }, gap: { dimension: "gap" },
    axle: { dimension: "axle" }, tube: { dimension: "tube" }, front: { dimension: "front" },
    rear: { dimension: "rear" }, frontFoot: { dimension: "frontFoot" }, rearFoot: { dimension: "rearFoot" },
    backInset: { dimension: "backInset" }, seatInset: { dimension: "seatInset" }, incline: { dimension: "incline" },
    decline: { dimension: "decline" }, tilt: { dimension: "tilt" }, padKg: { dimension: "padKg" },
    massKg: { dimension: "massKg" }, drop: { dimension: "drop" }, backSweep: { dimension: "backSweep" },
    seatSweep: { dimension: "seatSweep" }, rollerLength: { dimension: "rollerLength" },
    rollerDiameter: { dimension: "rollerDiameter" }, rollerHeight: { dimension: "rollerHeight" },
    rollerReach: { dimension: "rollerReach" },
  };
  const built = buildBench({
    ...size, padMaterial, frameMaterial, colors, squeeze,
    ...(roller && { roller: {
      length: size.rollerLength, diameter: size.rollerDiameter,
      height: size.rollerHeight, reach: size.rollerReach,
    } }),
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(built, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", built),
  });
}

function buildBench(
  input: AutoMovieArchetypeBench.IAdjustablePartParams & Record<"drop" | "backSweep" | "seatSweep", Measure>,
): IAutoMoviePartAssembly {
  const { back, seat, width, height, pad, axle, tube, front, rear } = input;
  const { padMaterial = "leather", frameMaterial = "steel", roller, squeeze } = input;
  const colors = { ...LOAD_COLORS.bench, ...input.colors };
  const halfGap: Measure = MEASURE.times(0.5, input.gap);
  /** From the pads' top to both axles, and the height of the axles. */
  const drop = input.drop;
  const level: Measure = MEASURE.less(height, drop);
  const behind: Measure = MEASURE.times(-1, MEASURE.plus(halfGap, input.backInset));
  const ahead: Measure = MEASURE.plus(halfGap, input.seatInset);
  /** Height of the risers, which take the arms over the yoke. */
  const swept: Measure = { operator: "max", left: input.backSweep, right: input.seatSweep };
  const post: Measure = MEASURE.less(MEASURE.less(level, swept), MEASURE.times(2.5, tube));
  /** Between the two arms: the pad and half an axle's play on either side. */
  const between: Measure = MEASURE.plus(width, axle);
  const arm: Measure = MEASURE.times(0.5, MEASURE.plus(between, tube));
  const yoke: Measure = MEASURE.plus(tube, post);
  const top: Measure = MEASURE.less(height, MEASURE.times(0.5, pad));

  /** A square tube of the base, which shares its weight by volume with the others. */
  const beam = (
    name: string,
    axis: "x" | "y" | "z",
    length: Measure,
    at: IStandingBodies.Point,
  ): Record<string, IStandingBodies.IWeighed> => ({
    [name]: {
      shape: {
        type: "box",
        width: axis === "x" ? length : tube,
        height: axis === "y" ? length : tube,
        depth: axis === "z" ? length : tube,
      },
      at,
      material: frameMaterial,
      color: colors.frame,
      weight: { type: "allocated" },
      drawing: dressOf(LOAD_DRESSES.bench, name),
    },
  });
  const rod = (
    name: string,
    from: IStandingBodies.Point,
    to: IStandingBodies.Point,
    radius: Measure,
    paint: AutoMovieArchetypeBench.Colored,
  ): Record<string, IStandingBodies.IWeighed> => ({
    [name]: {
      ...strutBetween(from, to, radius),
      material: paint === "pads" ? "foam" : "steel",
      color: colors[paint],
      weight: {
        type: "density",
        kgPerM3: paint === "pads"
          ? MATERIAL_DENSITIES.foamRubber
          : MATERIAL_DENSITIES.steel,
      },
      drawing: dressOf(LOAD_DRESSES.bench, name),
    },
  });
  const across = (
    name: string,
    y: Measure,
    z: Measure,
    length: Measure,
    radius: Measure,
    paint: AutoMovieArchetypeBench.Colored,
  ) =>
    rod(
      name,
      [MEASURE.times(-0.5, length), y, z],
      [MEASURE.times(0.5, length), y, z],
      radius,
      paint,
    );
  /** A pad along `Z`, whose share of the pads' weight goes by its length. */
  const cushion = (
    name: string,
    length: Measure,
    z: Measure,
  ): Record<string, IStandingBodies.IWeighed> => ({
    [name]: {
      shape: { type: "box", width, height: pad, depth: length },
      at: [0, top, z],
      material: padMaterial,
      color: colors.pads,
      weight: { type: "allocated" },
      drawing: dressOf(LOAD_DRESSES.bench, name),
      ...(squeeze === undefined ? {} : { yields: squeeze }),
    },
  });
  const thin: Measure = MEASURE.times(0.5, axle);
  const half: Measure = MEASURE.times(0.5, tube);
  const backMiddle: Measure = MEASURE.times(-1, MEASURE.plus(halfGap, MEASURE.times(0.5, back)));
  const head: Measure = MEASURE.times(-1, MEASURE.plus(halfGap, back));
  const headGrip = (side: 1 | -1): IStandingBodies.ISite => ({
    at: [MEASURE.times(MEASURE.times(0.25, side), width), top, head],
    turn: PART_FRAMES.Y_TO_NEG_Z,
    surface: { type: "span", length: MEASURE.times(0.5, width), radius: MEASURE.times(0.5, pad) },
  });
  const rollerZ: Measure = MEASURE.plus(halfGap, seat, roller?.reach ?? 0);
  // Both pads share one measured weight. Their common section gives
  // the volume allocation the same proportion as their lengths.
  const pads = declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {},
      back: {
        solids: cushion("back-pad", back, backMiddle),
        sites: {
          top: {
            at: [0, height, backMiddle],
            surface: { type: "rectangle", width, depth: back },
          },
          edge: sideEdge([MEASURE.times(0.5, width), height, backMiddle], back),
          leftHeadGrip: headGrip(1),
          rightHeadGrip: headGrip(-1),
        },
      },
      seat: {
        solids: cushion("seat-pad", seat, MEASURE.plus(halfGap, MEASURE.times(0.5, seat))),
        sites: {
          seat: frontEdgeSeat([0, height, MEASURE.plus(halfGap, seat)], width, seat),
        },
      },
    },
    joints: {
      // Raises the head end.
      backAngle: {
        type: "hinge",
        parent: "frame",
        child: "back",
        at: [0, level, behind],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [MEASURE.times(-1, input.decline), input.incline],
      },
      // Raises the front edge.
      seatAngle: {
        type: "hinge",
        parent: "frame",
        child: "seat",
        at: [0, level, ahead],
        turn: PART_FRAMES.Y_TO_NEG_X,
        range: [0, input.tilt],
        travel: SEAT,
      },
    },
    totalKg: input.padKg,
  });
  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: {
        solids: {
          ...beam("foot-front", "x", input.frontFoot, [0, half, front]),
          ...beam("foot-rear", "x", input.rearFoot, [0, half, MEASURE.times(-1, rear)]),
          ...beam("spine", "z", MEASURE.less(MEASURE.plus(front, rear), tube), [
            0,
            half,
            MEASURE.times(0.5, MEASURE.less(front, rear)),
          ]),
          ...beam("post", "y", post, [0, MEASURE.plus(tube, MEASURE.times(0.5, post)), 0]),
          ...beam("yoke", "x", MEASURE.plus(between, MEASURE.times(2, tube)), [
            0,
            MEASURE.plus(yoke, half),
            0,
          ]),
          ...Object.assign(
            {},
            ...(["left", "right"] as const).map((name) => {
              const x: Measure = MEASURE.times(name === "left" ? 1 : -1, arm);
              return {
                ...beam(`riser-${name}`, "y", swept, [
                  x,
                  MEASURE.plus(yoke, tube, MEASURE.times(0.5, swept)),
                  0,
                ]),
                ...beam(`arm-${name}`, "z", MEASURE.plus(MEASURE.less(ahead, behind), tube), [
                  x,
                  level,
                  MEASURE.times(0.5, MEASURE.plus(ahead, behind)),
                ]),
              };
            }),
          ),
          ...across("axle-back", level, behind, between, thin, "metal"),
          ...across("axle-seat", level, ahead, between, thin, "metal"),
          ...(roller === undefined
            ? {}
            : {
                ...across(
                  "roller",
                  roller.height,
                  rollerZ,
                  roller.length,
                  MEASURE.times(0.5, roller.diameter),
                  "pads",
                ),
                ...rod(
                  "roller-post",
                  [0, tube, front],
                  [0, roller.height, rollerZ],
                  thin,
                  "frame",
                ),
              }),
        },
        ...(roller === undefined
          ? {}
          : {
              sites: {
                legRest: {
                  at: [0, roller.height, rollerZ],
                  turn: PART_FRAMES.Y_TO_NEG_Z,
                  surface: {
                    type: "span",
                    length: roller.length,
                    radius: MEASURE.times(0.5, roller.diameter),
                  },
                  holds: { turnX: { type: "open" } },
                },
              },
            }),
      },
    },
    mounts: { pads: { body: "frame", part: pads } },
    exports: forwarded("pads", pads),
    totalKg: input.massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftHeadGrip", "rightHeadGrip"]])],
    },
  });
}
