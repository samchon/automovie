import type { IAutoMoviePartAssembly, IAutoMovieVector2 } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";
import { SKATEBOARD_MODELS } from "../sport-implements/SKATEBOARD_MODELS";
import { SKATEBOARD_REFERENCE } from "../sport-implements/SKATEBOARD_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/** A quarter of a round corner from its first side to its second. */
const QUARTER = [
  [1, 0],
  [0.9239, 0.3827],
  [0.7071, 0.7071],
  [0.3827, 0.9239],
  [0, 1],
] as const;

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
  const colors = { ...SPORT_COLORS.skateboard, ...input.colors };

  const wheelR: Measure = M.times(0.5, wheel);
  const deckBottom: Measure = M.plus(wheelR, truck);
  const deckTop: Measure = M.plus(deckBottom, thickness);
  const noseReach: Measure = M.times(nose, M.cosine(kick));
  const tailReach: Measure = M.times(tail, M.cosine(kick));
  const flat: Measure = M.less(M.less(length, noseReach), tailReach);
  const halfFlat: Measure = M.times(0.5, flat);
  const tip: Measure = M.less(width, M.times(2, corner));
  const inset: Measure = M.times(0.5, tip);
  const hangerWidth: Measure = M.less(width, M.times(2, tread));
  const halfHanger: Measure = M.times(0.5, hangerWidth);
  const halfThick: Measure = M.times(0.5, thickness);

  const kickShape = (run: Measure): IStandingBodies.ISolid["shape"] => ({
    type: "extrusion",
    outer: [
      { x: M.times(-0.5, width), y: 0 },
      { x: M.times(0.5, width), y: 0 },
      {
        center: { x: inset, y: M.less(run, corner) },
        radii: { x: corner, y: corner },
        from: 0,
        to: 90,
      },
      {
        center: { x: M.times(-1, inset), y: M.less(run, corner) },
        radii: { x: corner, y: corner },
        from: 90,
        to: 180,
      },
    ],
    depth: thickness,
  });

  const kickDrawing = (run: Measure): NonNullable<IStandingBodies.ISolid["drawing"]> =>
    Sketch.sweep<string>({
      correspondence: "parameter",
      spine: {
        points: [
          { x: 0, y: 0, z: M.times(-0.5, thickness) },
          { x: 0, y: 0, z: M.times(0.5, thickness) },
        ],
        normal: { x: 1, y: 0, z: 0 },
      },
      stations: ([[0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25]] as const).map(([at, cut]) => {
        const half: Measure = M.less(M.times(0.5, width), M.times(cut, thickness));
        const round: Measure = M.less(corner, M.times(cut, thickness));
        const inward: Measure = M.less(M.times(0.5, width), corner);
        const rise: Measure = M.less(run, corner);
        const right = QUARTER.map(([u, v]) => ({
          x: M.plus(inward, M.times(u, round)),
          y: M.plus(rise, M.times(v, round)),
        }));
        return {
          at,
          section: {
            type: "polygon" as const,
            points: [
              { x: half, y: 0 },
              ...right,
              ...[...right].reverse().map(({ x, y }) => ({ x: M.times(-1, x), y })),
              { x: M.times(-1, half), y: 0 },
            ] as readonly IAutoMovieVector2[],
          },
        };
      }),
    });

  // Nose kick: hinged at z = -halfFlat, y = deckBottom, tilted up by kick toward -Z.
  const noseAngle: Measure = M.less(kick, 90);
  const tailAngle: Measure = M.less(90, kick);
  const sinKick: Measure = M.sine(kick);
  const cosKick: Measure = M.cosine(kick);

  const bodies: Record<string, IStandingBodies.IBody> = {
    deck: {
      solids: {
        deck: {
          material: "wood",
          color: colors.deck,
          weight: { type: "allocated" },
          shape: { type: "box", width, height: thickness, depth: flat },
          at: [0, M.plus(deckBottom, halfThick), 0],
          drawing: dressOf(SPORT_DRESSES.skateboard, "deck"),
        },
        noseKick: {
          material: "wood",
          color: colors.deck,
          weight: { type: "allocated" },
          shape: kickShape(nose),
          origin: [0, 0, M.times(-0.5, thickness)],
          at: [0, deckBottom, M.times(-1, halfFlat)],
          turn: turnedFrame("x", noseAngle),
          drawing: kickDrawing(nose),
        },
        tailKick: {
          material: "wood",
          color: colors.deck,
          weight: { type: "allocated" },
          shape: kickShape(tail),
          origin: [0, 0, M.times(0.5, thickness)],
          at: [0, deckBottom, halfFlat],
          turn: turnedFrame("x", tailAngle),
          drawing: kickDrawing(tail),
        },
      },
      sites: {
        top: {
          at: [0, deckTop, 0],
          surface: { type: "rectangle", width, depth: flat },
        },
        frontStance: {
          at: [0, deckTop, M.times(-0.5, wheelbase)],
          surface: { type: "rectangle", width, depth: baseplate },
        },
        rearStance: {
          at: [0, deckTop, M.times(0.5, wheelbase)],
          surface: { type: "rectangle", width, depth: baseplate },
        },
        nose: {
          at: [
            0,
            M.plus(deckBottom, M.plus(M.times(nose, sinKick), M.times(thickness, cosKick))),
            M.less(M.times(-1, halfFlat), M.less(noseReach, M.times(thickness, sinKick))),
          ],
          turn: turnedFrame("x", kick),
          surface: { type: "span", length: tip, radius: halfThick },
        },
        tail: {
          at: [
            0,
            M.plus(deckBottom, M.plus(M.times(tail, sinKick), M.times(thickness, cosKick))),
            M.plus(halfFlat, M.less(tailReach, M.times(thickness, sinKick))),
          ],
          turn: turnedFrame("x", M.times(-1, kick)),
          surface: { type: "span", length: tip, radius: halfThick },
        },
        tailFace: {
          at: [
            0,
            M.plus(deckBottom, M.times(tail, sinKick)),
            M.plus(halfFlat, tailReach),
          ],
          turn: turnedFrame("x", M.times(-1, kick)),
          surface: { type: "span", length: tip, radius: halfThick },
        },
        tailStance: {
          at: [
            0,
            M.plus(deckBottom, M.plus(M.times(M.less(tail, pop), sinKick), M.times(thickness, cosKick))),
            M.plus(halfFlat, M.less(M.times(M.less(tail, pop), cosKick), M.times(thickness, sinKick))),
          ],
          turn: turnedFrame("x", M.times(-1, kick)),
          surface: { type: "rectangle", width: tip, depth: M.times(2, pop) },
        },
      },
    },
  };

  const joints: Record<string, IStandingBodies.IJoint> = {};
  const negLean: Measure = M.times(-1, lean);

  for (const { end, restPrefix, z, pivotX } of [
    { end: "front", restPrefix: "front", z: M.times(-0.5, wheelbase), pivotX: M.less(pivot, 90) },
    { end: "back", restPrefix: "rear", z: M.times(0.5, wheelbase), pivotX: M.less(90, pivot) },
  ] as const) {
    const truckName: string = `truck_${end}`;
    bodies[truckName] = {
      solids: {
        hanger: {
          material: "steel",
          color: colors.trucks,
          weight: { type: "allocated" },
          shape: { type: "box", width: hangerWidth, height: truck, depth: baseplate },
          at: [0, M.plus(wheelR, M.times(0.5, truck)), z],
          drawing: dressOf(SPORT_DRESSES.skateboard, `truck-${end}`),
        },
      },
      sites: {
        [`${restPrefix}LeftWheelRest`]: {
          at: [M.times(-1, M.plus(halfHanger, M.times(0.5, tread))), 0, z],
          surface: { type: "span", length: tread, radius: wheelR },
        },
        [`${restPrefix}RightWheelRest`]: {
          at: [M.plus(halfHanger, M.times(0.5, tread)), 0, z],
          surface: { type: "span", length: tread, radius: wheelR },
        },
      },
    };
    joints[`${end}Lean`] = {
      type: "hinge",
      parent: "deck",
      child: truckName,
      at: [0, M.plus(wheelR, M.times(0.5, truck)), z],
      turn: turnedFrame("x", pivotX),
      range: [negLean, lean],
    };

    for (const { side, dir } of [
      { side: "left", dir: -1 },
      { side: "right", dir: 1 },
    ] as const) {
      const wheelName: string = `wheel_${end}_${side}`;
      const wx: Measure = M.times(dir, M.plus(halfHanger, M.times(0.5, tread)));
      bodies[wheelName] = {
        solids: {
          tyre: {
            material: "rubber",
            color: colors.wheels,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              stations: [
                { y: M.times(-0.5, tread), outer: wheelR },
                { y: M.times(0.5, tread), outer: wheelR },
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
    totalKg: massKg,
  });
}
