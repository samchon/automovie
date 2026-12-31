import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";

import type { AutoMovieArchetypeJumpRope } from "../../../../templates/gym/AutoMovieArchetypeJumpRope";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { forwarded } from "../part-templates/mechanism/forwarded";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { JUMP_ROPE_CABLES } from "../training-apparatus/JUMP_ROPE_CABLES";
import { JUMP_ROPE_HANDLES } from "../training-apparatus/JUMP_ROPE_HANDLES";
import { JUMP_ROPE_REFERENCE } from "../training-apparatus/JUMP_ROPE_REFERENCE";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A skipping rope along `X`, either laid straight on the floor or opened into a swinging loop
 * rotating about the common handle axis.
 */
export function declareJumpRopePart(
  input: AutoMovieArchetypeJumpRope.IPartParams = {},
): IAutoMoviePartAssembly {
  const { cable = "10ft", handle = "SR-1", swing } = input;
  const stock = input.stock ?? (cable === "specimen" ? undefined : JUMP_ROPE_CABLES[cable].stock);
  const handleLength = input.handleLength ??
    (handle === "specimen" ? undefined : JUMP_ROPE_HANDLES[handle].handleLength);
  const limits = {
    stock: authoredLimit<"stock" | "handleLength">("m", "The cable has a length."),
    handleLength: authoredLimit<"stock" | "handleLength">("m", "A handle has a length."),
  };
  const built = build(input, { dimension: "stock" }, { dimension: "handleLength" });
  if (!swing) {
    const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {
      ...(stock === undefined ? {} : { stock }),
      ...(handleLength === undefined ? {} : { handleLength }),
    };
    const draw = AutoMovieArchetypeDraw.draw<"stock" | "handleLength">({
      family: "jumpRope", units: { stock: "m", handleLength: "m" }, limits, unseeded: "midpoint",
    });
    return AutoMovieArchetypePart.assemble({
      base: "drawn",
      uses: { drawn: AutoMovieArchetypePart.use(built, { draw, bindings }) },
      joins: {},
      ...forwarded("drawn", built),
    });
  }
  const half = { dimension: "halfSpan" } as const;
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {
    ...(stock === undefined ? {} : { stock }),
    ...(handleLength === undefined ? {} : { handleLength }),
    ...(swing.separation === undefined ? {} : { separation: swing.separation }),
    ...(swing.reach === undefined ? {} : { reach: swing.reach }),
  };
  const draw = AutoMovieArchetypeDraw.draw<"stock" | "handleLength" | "separation" | "halfSpan" | "reach" | "length">({
    family: "jumpRope",
    unseeded: "midpoint",
    units: { stock: "m", handleLength: "m", separation: "m", halfSpan: "m", reach: "m", length: "m" },
    limits: {
      ...limits,
      separation: authoredLimit("m", "The hands stand apart."),
      ...(swing.reach === undefined ? {} : {
        reach: {
          unit: "m", minimum: "halfSpan", maximum: null, open: "minimum",
          source: "Omit reach for a semicircle. A straight leg has positive length.",
        } as const,
      }),
    },
    laws: {
      halfSpan: { operator: "*", left: 0.5, right: { dimension: "separation" } },
      ...(swing.reach === undefined ? { reach: { operator: "*" as const, left: 1, right: half } } : {}),
      length: {
        operator: "+",
        left: { operator: "*", left: Math.PI, right: half },
        right: { operator: "*", left: 2, right: { operator: "-", left: { dimension: "reach" }, right: half } },
      },
    },
    constraints: [{ terms: { length: 1, stock: -1 }, maximum: 0, reason: "The loop is cut from the available cable." }],
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(built, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", built),
  });
}

function build(
  input: AutoMovieArchetypeJumpRope.IPartParams,
  stock: Measure,
  handleLength: Measure,
): IAutoMoviePartAssembly {
  const gripDiameter: Measure = input.gripDiameter ?? JUMP_ROPE_REFERENCE.gripDiameter;
  const cord: Measure = input.cord ?? JUMP_ROPE_REFERENCE.cord;
  const massKg: Measure = input.massKg ?? 0.15;
  const colors = { ...TRAINING_COLORS.jumpRope, ...input.colors };

  const thin: Measure = MEASURE.times(0.5, cord);
  const thick: Measure = MEASURE.times(0.5, gripDiameter);
  const handleDress = dressOf(TRAINING_DRESSES.jumpRope, "leftHandle");

  if (input.swing === undefined) {
    const inner: Measure = MEASURE.times(0.5, stock);
    const level: Measure = thick;
    return declareStandingBodies({
      base: "rope",
      bodies: {
        rope: {
          solids: {
            cord: {
              material: "composite",
              color: colors.cord,
              weight: { type: "allocated" },
              ...strutBetween([MEASURE.times(-1, inner), level, 0], [inner, level, 0], thin),
            },
            leftHandle: {
              material: "composite",
              color: colors.handles,
              weight: { type: "allocated" },
              shape: roundRod(handleLength, thick),
              at: [inner, level, 0],
              turn: PART_FRAMES.Y_TO_POS_X_ROLL,
              drawing: handleDress,
            },
            rightHandle: {
              material: "composite",
              color: colors.handles,
              weight: { type: "allocated" },
              shape: roundRod(handleLength, thick),
              at: [MEASURE.times(-1, inner), level, 0],
              turn: PART_FRAMES.Y_TO_NEG_X_ROLL,
              drawing: handleDress,
            },
          },
          sites: {
            leftGrip: {
              at: [MEASURE.plus(inner, MEASURE.times(0.5, handleLength)), level, 0],
              surface: { type: "span", length: handleLength, radius: thick },
              holds: { turnX: { type: "open" } },
            },
            rightGrip: {
              at: [MEASURE.times(-1, MEASURE.plus(inner, MEASURE.times(0.5, handleLength))), level, 0],
              surface: { type: "span", length: handleLength, radius: thick },
              holds: { turnX: { type: "open" } },
            },
          },
        },
      },
      totalKg: massKg,
      rig: {
        symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])],
      },
    });
  }

  const halfSpan: Measure = { dimension: "halfSpan" };
  const hasLegs: boolean = input.swing.reach !== undefined;
  const reach: Measure = { dimension: "reach" };
  const leg: Measure = hasLegs ? MEASURE.less(reach, halfSpan) : 0;

  const loopSolids: Record<string, IStandingBodies.Solid> = {
    cordArc: {
      material: "composite",
      color: colors.cord,
      weight: { type: "allocated" },
      shape: {
        type: "torus",
        radius: halfSpan,
        tube: thin,
        arc: { from: 0, to: 180 },
      },
      at: [0, leg, 0],
      turn: PART_FRAMES.Y_TO_NEG_Z,
    },
  };
  if (hasLegs) {
    loopSolids["cordLegLeft"] = {
      material: "composite",
      color: colors.cord,
      weight: { type: "allocated" },
      shape: roundRod(leg, thin),
      at: [halfSpan, 0, 0],
    };
    loopSolids["cordLegRight"] = {
      material: "composite",
      color: colors.cord,
      weight: { type: "allocated" },
      shape: roundRod(leg, thin),
      at: [MEASURE.times(-1, halfSpan), 0, 0],
    };
  }

  return declareStandingBodies({
    base: "handles",
    bodies: {
      handles: {
        solids: {
          leftHandle: {
            material: "composite",
            color: colors.handles,
            weight: { type: "allocated" },
            shape: roundRod(handleLength, thick),
            at: [halfSpan, 0, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            drawing: handleDress,
          },
          rightHandle: {
            material: "composite",
            color: colors.handles,
            weight: { type: "allocated" },
            shape: roundRod(handleLength, thick),
            at: [MEASURE.times(-1, halfSpan), 0, 0],
            turn: PART_FRAMES.Y_TO_NEG_X_ROLL,
            drawing: handleDress,
          },
        },
        sites: {
          leftGrip: {
            at: [MEASURE.plus(halfSpan, MEASURE.times(0.5, handleLength)), 0, 0],
            surface: { type: "span", length: handleLength, radius: thick },
            holds: { turnX: { type: "open" } },
          },
          rightGrip: {
            at: [MEASURE.times(-1, MEASURE.plus(halfSpan, MEASURE.times(0.5, handleLength))), 0, 0],
            surface: { type: "span", length: handleLength, radius: thick },
            holds: { turnX: { type: "open" } },
          },
        },
      },
      loop: {
        solids: loopSolids,
        sites: {
          cordTop: {
            at: [0, MEASURE.plus(reach, thin), 0],
            surface: { type: "point" },
          },
        },
      },
    },
    joints: {
      ropeTurn: {
        type: "hinge",
        parent: "handles",
        child: "loop",
        at: [0, 0, 0],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: "endless",
      },
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])],
    },
  });
}
