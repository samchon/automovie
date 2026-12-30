import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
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
  const { roller, padMaterial, frameMaterial, colors, ...sizes } = input;
  const units = {
    back: "m", seat: "m", width: "m", height: "m", pad: "m", gap: "m",
    axle: "m", tube: "m", front: "m", rear: "m", frontFoot: "m", rearFoot: "m",
    backInset: "m", seatInset: "m", incline: "degrees", decline: "degrees", tilt: "degrees",
    padKg: "kg", massKg: "kg", drop: "m", backSweep: "m", seatSweep: "m",
    rollerLength: "m", rollerDiameter: "m", rollerHeight: "m", rollerReach: "m",
  } as const;
  return declareDrawnPart<keyof typeof units>({
    family: "adjustableBench",
    units,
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
  }, {
    ...sizes,
    ...(roller && {
      rollerHeight: roller.height, rollerReach: roller.reach,
      rollerLength: roller.length, rollerDiameter: roller.diameter,
    }),
  }, (size) => buildBench({
    ...size, padMaterial, frameMaterial, colors,
    ...(roller && { roller: {
      length: size.rollerLength, diameter: size.rollerDiameter,
      height: size.rollerHeight, reach: size.rollerReach,
    } }),
  }));
}

function buildBench(
  input: AutoMovieArchetypeBench.IAdjustablePartParams & Record<"drop" | "backSweep" | "seatSweep", Measure>,
): IAutoMoviePartAssembly {
  const { back, seat, width, height, pad, axle, tube, front, rear } = input;
  const { padMaterial = "leather", frameMaterial = "steel", roller } = input;
  const colors = { ...LOAD_COLORS.bench, ...input.colors };
  const halfGap: Measure = M.times(0.5, input.gap);
  /** From the pads' top to both axles, and the height of the axles. */
  const drop = input.drop;
  const level: Measure = M.less(height, drop);
  const behind: Measure = M.times(-1, M.plus(halfGap, input.backInset));
  const ahead: Measure = M.plus(halfGap, input.seatInset);
  /** Height of the risers, which take the arms over the yoke. */
  const swept: Measure = { operator: "max", left: input.backSweep, right: input.seatSweep };
  const post: Measure = M.less(M.less(level, swept), M.times(2.5, tube));
  /** Between the two arms: the pad and half an axle's play on either side. */
  const between: Measure = M.plus(width, axle);
  const arm: Measure = M.times(0.5, M.plus(between, tube));
  const yoke: Measure = M.plus(tube, post);
  const top: Measure = M.less(height, M.times(0.5, pad));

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
      [M.times(-0.5, length), y, z],
      [M.times(0.5, length), y, z],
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
    },
  });
  const thin: Measure = M.times(0.5, axle);
  const half: Measure = M.times(0.5, tube);
  const backMiddle: Measure = M.times(-1, M.plus(halfGap, M.times(0.5, back)));
  const head: Measure = M.times(-1, M.plus(halfGap, back));
  const headGrip = (side: 1 | -1): IStandingBodies.ISite => ({
    at: [M.times(M.times(0.25, side), width), top, head],
    turn: PART_FRAMES.Y_TO_NEG_Z,
    surface: { type: "span", length: M.times(0.5, width), radius: M.times(0.5, pad) },
  });
  const rollerZ: Measure = M.plus(halfGap, seat, roller?.reach ?? 0);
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
          edge: sideEdge([M.times(0.5, width), height, backMiddle], back),
          leftHeadGrip: headGrip(1),
          rightHeadGrip: headGrip(-1),
        },
      },
      seat: {
        solids: cushion("seat-pad", seat, M.plus(halfGap, M.times(0.5, seat))),
        sites: {
          seat: frontEdgeSeat([0, height, M.plus(halfGap, seat)], width, seat),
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
        range: [M.times(-1, input.decline), input.incline],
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
          ...beam("foot-rear", "x", input.rearFoot, [0, half, M.times(-1, rear)]),
          ...beam("spine", "z", M.less(M.plus(front, rear), tube), [
            0,
            half,
            M.times(0.5, M.less(front, rear)),
          ]),
          ...beam("post", "y", post, [0, M.plus(tube, M.times(0.5, post)), 0]),
          ...beam("yoke", "x", M.plus(between, M.times(2, tube)), [
            0,
            M.plus(yoke, half),
            0,
          ]),
          ...Object.assign(
            {},
            ...(["left", "right"] as const).map((name) => {
              const x: Measure = M.times(name === "left" ? 1 : -1, arm);
              return {
                ...beam(`riser-${name}`, "y", swept, [
                  x,
                  M.plus(yoke, tube, M.times(0.5, swept)),
                  0,
                ]),
                ...beam(`arm-${name}`, "z", M.plus(M.less(ahead, behind), tube), [
                  x,
                  level,
                  M.times(0.5, M.plus(ahead, behind)),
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
                  M.times(0.5, roller.diameter),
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
                    radius: M.times(0.5, roller.diameter),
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
