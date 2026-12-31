import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { MEASURE } from "../authored-measures/MEASURE";
import { projected } from "../authored-measures/projected";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { turnedFrame } from "../part-templates/turnedFrame";
import { SKATEBOARD_MODELS } from "../sport-implements/SKATEBOARD_MODELS";
import { SKATEBOARD_REFERENCE } from "../sport-implements/SKATEBOARD_REFERENCE";
import { SKATEBOARD_UNITS } from "../sport-implements/SKATEBOARD_UNITS";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;
type Dimension = AutoMovieArchetypeSkateboard.Dimension;

/**
 * A skateboard standing on its four wheels at `y = 0`, nose toward `-Z`, with two leaning
 * trucks and four independently spinning wheels with rolling bands.
 */
export function declareSkateboardPart(
  input: AutoMovieArchetypeSkateboard.IPartParams = {},
): IAutoMoviePartAssembly {
  const model = SKATEBOARD_MODELS[input.model ?? "7.75x31.75"];
  const {
    width = model.width,
    length = model.length,
    wheelbase = model.wheelbase,
    thickness,
    truck,
    wheel,
    tread = 0.032,
    baseplate = 0.08,
    nose,
    tail,
    kick,
    corner,
    pop,
    lean,
    pivot,
    massKg = 3,
  } = { ...SKATEBOARD_REFERENCE, ...input };
  return declareDrawnPart<Dimension>(
    {
      family: "skateboard",
      units: SKATEBOARD_UNITS,
      laws: {
        noseReach: projected("nose", "kick"),
        tailReach: projected("tail", "kick"),
      },
    },
    {
      width, length, wheelbase, thickness, truck, wheel, tread, baseplate, nose, tail,
      kick, corner, pop, lean, pivot, mass: massKg,
    },
    (size) => build(size, input.colors),
  );
}

function build(
  size: Readonly<Record<Dimension, Measure>>,
  paint: AutoMovieArchetypeSkateboard.IPartParams["colors"],
): IAutoMoviePartAssembly {
  const {
    width, length, wheelbase, thickness, truck, wheel, tread, baseplate, nose, tail,
    kick, corner, pop, lean, pivot, mass, noseReach, tailReach,
  } = size;
  const colors = { ...SPORT_COLORS.skateboard, ...paint };

  const wheelR: Measure = MEASURE.times(0.5, wheel);
  const deckBottom: Measure = MEASURE.plus(wheelR, truck);
  const deckTop: Measure = MEASURE.plus(deckBottom, thickness);
  const flat: Measure = MEASURE.less(MEASURE.less(length, noseReach), tailReach);
  const halfFlat: Measure = MEASURE.times(0.5, flat);
  const tip: Measure = MEASURE.less(width, MEASURE.times(2, corner));
  const inset: Measure = MEASURE.times(0.5, tip);
  const hangerWidth: Measure = MEASURE.less(width, MEASURE.times(2, tread));
  const halfHanger: Measure = MEASURE.times(0.5, hangerWidth);
  const halfThick: Measure = MEASURE.times(0.5, thickness);

  const kickShape = (run: Measure): IStandingBodies.ISolid["shape"] => ({
    type: "extrusion",
    outer: [
      { x: MEASURE.times(-0.5, width), y: 0 },
      { x: MEASURE.times(0.5, width), y: 0 },
      {
        center: { x: inset, y: MEASURE.less(run, corner) },
        radii: { x: corner, y: corner },
        from: 0,
        to: 90,
      },
      {
        center: { x: MEASURE.times(-1, inset), y: MEASURE.less(run, corner) },
        radii: { x: corner, y: corner },
        from: 90,
        to: 180,
      },
    ],
    depth: thickness,
  });

  const kickDrawing = (run: Measure): NonNullable<IStandingBodies.ISolid["drawing"]> =>
    AutoMovieArchetypeSketch.sweep<string>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: 0, z: MEASURE.times(-0.5, thickness) },
          { x: 0, y: 0, z: MEASURE.times(0.5, thickness) },
        ],
        normal: { x: 1, y: 0, z: 0 },
      },
      stations: ([[0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25]] as const).map(([at, cut]) => {
        const half: Measure = MEASURE.less(MEASURE.times(0.5, width), MEASURE.times(cut, thickness));
        const round: Measure = MEASURE.less(corner, MEASURE.times(cut, thickness));
        const inward: Measure = MEASURE.less(MEASURE.times(0.5, width), corner);
        const rise: Measure = MEASURE.less(run, corner);
        const radii = { x: round, y: round };
        return {
          at,
          section: {
            type: "polygon" as const,
            points: [
              { x: half, y: 0 },
              { center: { x: inward, y: rise }, radii, from: 0, to: 90 },
              { center: { x: MEASURE.times(-1, inward), y: rise }, radii, from: 90, to: 180 },
              { x: MEASURE.times(-1, half), y: 0 },
            ],
          },
        };
      }),
    });

  // Nose kick: hinged at z = -halfFlat, y = deckBottom, tilted up by kick toward -Z.
  const noseAngle: Measure = MEASURE.less(kick, 90);
  const tailAngle: Measure = MEASURE.less(90, kick);
  const end = { type: "span", length: tip, radius: halfThick } as const;

  const bodies: Record<string, IStandingBodies.IBody> = {
    deck: {
      solids: {
        deck: {
          material: "wood",
          color: colors.deck,
          weight: { type: "allocated" },
          shape: { type: "box", width, height: thickness, depth: flat },
          at: [0, MEASURE.plus(deckBottom, halfThick), 0],
          drawing: dressOf(SPORT_DRESSES.skateboard, "deck"),
        },
        noseKick: {
          material: "wood",
          color: colors.deck,
          weight: { type: "allocated" },
          shape: kickShape(nose),
          origin: [0, 0, MEASURE.times(-0.5, thickness)],
          at: [0, deckBottom, MEASURE.times(-1, halfFlat)],
          turn: turnedFrame("x", noseAngle),
          drawing: kickDrawing(nose),
          sites: {
            nose: { at: [0, nose, halfThick], turn: PART_FRAMES.Y_TO_POS_Z, surface: end },
          },
        },
        tailKick: {
          material: "wood",
          color: colors.deck,
          weight: { type: "allocated" },
          shape: kickShape(tail),
          origin: [0, 0, MEASURE.times(0.5, thickness)],
          at: [0, deckBottom, halfFlat],
          turn: turnedFrame("x", tailAngle),
          drawing: kickDrawing(tail),
          sites: {
            tail: { at: [0, tail, MEASURE.times(-1, halfThick)], turn: PART_FRAMES.Y_TO_NEG_Z, surface: end },
            tailFace: { at: [0, tail, halfThick], turn: PART_FRAMES.Y_TO_NEG_Z, surface: end },
            tailStance: {
              at: [0, MEASURE.less(tail, pop), MEASURE.times(-1, halfThick)],
              turn: PART_FRAMES.Y_TO_NEG_Z,
              surface: { type: "rectangle", width: tip, depth: MEASURE.times(2, pop) },
            },
          },
        },
      },
      sites: {
        top: {
          at: [0, deckTop, 0],
          surface: { type: "rectangle", width, depth: flat },
        },
        frontStance: {
          at: [0, deckTop, MEASURE.times(-0.5, wheelbase)],
          surface: { type: "rectangle", width, depth: baseplate },
        },
        rearStance: {
          at: [0, deckTop, MEASURE.times(0.5, wheelbase)],
          surface: { type: "rectangle", width, depth: baseplate },
        },
      },
    },
  };

  const joints: Record<string, IStandingBodies.IJoint> = {};
  const negLean: Measure = MEASURE.times(-1, lean);

  for (const { end, restPrefix, z, pivotX } of [
    { end: "front", restPrefix: "front", z: MEASURE.times(-0.5, wheelbase), pivotX: MEASURE.less(pivot, 90) },
    { end: "back", restPrefix: "rear", z: MEASURE.times(0.5, wheelbase), pivotX: MEASURE.less(90, pivot) },
  ] as const) {
    const truckName: string = `truck_${end}`;
    bodies[truckName] = {
      solids: {
        hanger: {
          material: "steel",
          color: colors.trucks,
          weight: { type: "allocated" },
          shape: { type: "box", width: hangerWidth, height: truck, depth: baseplate },
          at: [0, MEASURE.plus(wheelR, MEASURE.times(0.5, truck)), z],
          drawing: dressOf(SPORT_DRESSES.skateboard, `truck-${end}`),
        },
      },
      sites: {
        [`${restPrefix}LeftWheelRest`]: {
          at: [MEASURE.times(-1, MEASURE.plus(halfHanger, MEASURE.times(0.5, tread))), 0, z],
          surface: { type: "span", length: tread, radius: wheelR },
        },
        [`${restPrefix}RightWheelRest`]: {
          at: [MEASURE.plus(halfHanger, MEASURE.times(0.5, tread)), 0, z],
          surface: { type: "span", length: tread, radius: wheelR },
        },
      },
    };
    joints[`${end}Lean`] = {
      type: "hinge",
      parent: "deck",
      child: truckName,
      at: [0, MEASURE.plus(wheelR, MEASURE.times(0.5, truck)), z],
      turn: turnedFrame("x", pivotX),
      range: [negLean, lean],
    };

    for (const { side, dir } of [
      { side: "left", dir: -1 },
      { side: "right", dir: 1 },
    ] as const) {
      const wheelName: string = `wheel_${end}_${side}`;
      const wx: Measure = MEASURE.times(dir, MEASURE.plus(halfHanger, MEASURE.times(0.5, tread)));
      bodies[wheelName] = {
        solids: {
          tyre: {
            material: "rubber",
            color: colors.wheels,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              stations: [
                { y: MEASURE.times(-0.5, tread), outer: wheelR },
                { y: MEASURE.times(0.5, tread), outer: wheelR },
              ],
            },
            at: [wx, wheelR, z],
            turn: PART_FRAMES.Y_TO_NEG_X,
            drawing: dressOf(SPORT_DRESSES.skateboard, `wheel-${end}-${side}`),
          },
        },
      };
      joints[`${end}-${side}-spin`] = {
        type: "hinge",
        parent: truckName,
        child: wheelName,
        at: [wx, wheelR, z],
        turn: PART_FRAMES.Y_TO_NEG_X,
        range: "endless",
      };
    }
  }

  return declareStandingBodies({
    base: "deck",
    bodies,
    joints,
    totalKg: mass,
  });
}
