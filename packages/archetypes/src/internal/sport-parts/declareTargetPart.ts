import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { turnedFrame } from "../part-templates/turnedFrame";
import { TARGET_COLORS } from "../shooting-target/TARGET_COLORS";
import { TARGET_DRESSES } from "../shooting-target/TARGET_DRESSES";
import { TARGET_FORMS } from "../shooting-target/TARGET_FORMS";
import { TARGET_REFERENCE } from "../shooting-target/TARGET_REFERENCE";
import { WIRE_DIGITS } from "../shooting-target/WIRE_DIGITS";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A shooting target (`dartboard` or `archery` butt on a stand) facing `+Z` with its back at
 * `z = 0` and its scoring bull at `middle` above the floor.
 */
export function declareTargetPart(
  input: AutoMovieArchetypeTarget.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeTarget.Kind = input.kind ?? "dartboard";
  const form = { ...TARGET_FORMS[kind], ...input.form };
  const ref = TARGET_REFERENCE[kind];
  const face: Measure = input.face ?? ref.face;
  const width: Measure = input.width ?? ref.width;
  const height: Measure = input.height ?? ref.height ?? width;
  const depth: Measure = input.depth ?? ref.depth;
  const layer: Measure = input.layer ?? ref.layer;
  const middle: Measure = input.middle ?? ref.middle;
  const massKg: Measure = input.massKg ?? ("mass" in ref ? ref.mass : 20);
  const colors = { ...TARGET_COLORS, ...input.colors };
  const dressRows = TARGET_DRESSES[form.round ? "round" : "square"];
  const dress = (piece: string) => dressOf(dressRows, piece);

  const faceR: Measure = MEASURE.times(0.5, face);
  const halfW: Measure = MEASURE.times(0.5, width);
  const halfH: Measure = MEASURE.times(0.5, height);
  const halfLayer: Measure = MEASURE.times(0.5, layer);
  const layerCenterZ: Measure = MEASURE.plus(depth, halfLayer);
  const material: string | undefined =
    typeof form.material === "string" ? form.material : undefined;

  const solids: Record<string, IStandingBodies.Solid> = {
    body: form.round
      ? {
          material,
          color: colors.body,
          weight: { type: "allocated" },
          shape: roundRod(depth, halfW),
          at: [0, middle, 0],
          turn: PART_FRAMES.Y_TO_POS_Z,
          drawing: dress("body"),
        }
      : {
          material,
          color: colors.body,
          weight: { type: "allocated" },
          shape: { type: "box", width, height, depth },
          at: [0, middle, MEASURE.times(0.5, depth)],
          drawing: dress("body"),
        },
  };

  const divided: boolean = form.rings.some(({ colors }, index) => index > 0 && colors.length > 1);
  const even: Record<string, IStandingBodies.Solid> = {};
  const odd: Record<string, IStandingBodies.Solid> = {};
  const step = MEASURE.over(360, { dimension: "{sector.count}" });
  form.rings.forEach(({ to, colors: painted }, index) => {
    const outer: Measure = MEASURE.times(to, faceR);
    const inner: Measure | undefined =
      index === 0 ? undefined : MEASURE.times(form.rings[index - 1]!.to, faceR);
    if (painted.length === 1 || inner === undefined) {
      solids[`ring${index + 1}`] = {
        material,
        color: colors[painted[0]],
        weight: { type: "allocated" },
        shape:
          inner === undefined
            ? roundRod(layer, outer)
            : {
                type: "tube",
                stations: [
                  { y: 0, inner, outer },
                  { y: layer, inner, outer },
                ],
              },
        at: [0, middle, depth],
        turn: PART_FRAMES.Y_TO_POS_Z,
      };
      return;
    }

    const from = MEASURE.plus(90, MEASURE.times(MEASURE.less({ dimension: "{sector}" }, 0.5), step));
    for (const [pieces, color] of [[even, painted[0]], [odd, painted[1]!]] as const) {
      pieces[`ring${index + 1}s{sector}`] = {
        material,
        color: colors[color],
        weight: { type: "allocated" },
        shape: {
          type: "extrusion",
          outer: [
            { center: { x: 0, y: 0 }, radii: { x: outer, y: outer }, from, to: MEASURE.plus(from, step) },
            { center: { x: 0, y: 0 }, radii: { x: inner, y: inner }, from: MEASURE.plus(from, step), to: from },
          ],
          depth: layer,
        },
        at: [0, middle, layerCenterZ],
      };
    }
  });

  if (form.surround) {
    solids["surround"] = {
      material,
      color: colors.surround,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, inner: faceR, outer: halfW },
          { y: layer, inner: faceR, outer: halfW },
        ],
      },
      at: [0, middle, depth],
      turn: PART_FRAMES.Y_TO_POS_Z,
    };
  }

  if (form.numbers !== null) {
    const { height: share, wire, order, advance } = form.numbers;
    const tall = MEASURE.times(share, width);
    const radius = MEASURE.times(MEASURE.times(0.5, wire), width);
    const out = MEASURE.times(0.5, MEASURE.plus(faceR, halfW));
    const level = MEASURE.plus(depth, layer, radius);
    // Bend each different wire once. Position the digits of each number in its own frame.
    const figures = new Map<string, IStandingBodies.ISolid["shape"]>();
    order.forEach((number, position) => {
      const angle = MEASURE.over(MEASURE.times(-360, position), order.length);
      const turn = turnedFrame("z", angle);
      Array.from(String(number)).forEach((digit, index, digits) => {
        let shape = figures.get(digit);
        if (shape === undefined) {
          const stations = WIRE_DIGITS[digit];
          // The draw reports unsupported labels at their authored position.
          if (stations === undefined) return;
          shape = {
            type: "path",
            round: true,
            radius,
            points: stations.map((station) => "at" in station
              ? { x: MEASURE.times(station.at[0], tall), y: MEASURE.times(station.at[1], tall), z: 0 }
              : {
                  center: { x: MEASURE.times(station.center[0], tall), y: MEASURE.times(station.center[1], tall) },
                  radii: { x: MEASURE.times(station.radii[0], tall), y: MEASURE.times(station.radii[1], tall) },
                  from: station.from,
                  to: station.to,
                }),
          };
          figures.set(digit, shape);
        }
        const across = MEASURE.times(MEASURE.times(advance, MEASURE.less(index, MEASURE.times(0.5, MEASURE.less(digits.length, 1)))), tall);
        solids[`digit${digit}-${position}-${index}`] = {
          material: "steel",
          color: colors.numbers,
          weight: { type: "drawing" },
          shape,
          at: [0, middle, level],
          origin: [MEASURE.times(-1, across), MEASURE.times(-1, out), 0],
          turn,
        };
      });
    });
  }

  if (form.stand !== null) {
    const stand = form.stand;
    const thick: Measure = MEASURE.times(MEASURE.times(0.5, stand.thick), width);
    const footZ: Measure = MEASURE.times(-1, thick);
    const lowY: Measure = MEASURE.less(middle, halfH);
    const topY: Measure = MEASURE.plus(middle, halfH);
    const ledgeH: Measure = MEASURE.times(stand.ledge, width);
    const legX: Measure = MEASURE.times(MEASURE.times(0.5, stand.apart), width);

    solids["legLeft"] = {
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      shape: roundRod(topY, thick),
      at: [legX, 0, footZ],
      drawing: dress("legLeft"),
    };
    solids["legRight"] = {
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      shape: roundRod(topY, thick),
      at: [MEASURE.times(-1, legX), 0, footZ],
      drawing: dress("legRight"),
    };
    solids["crossbar"] = {
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      ...strutBetween([MEASURE.times(-1, legX), middle, footZ], [legX, middle, footZ], thick),
      drawing: dress("crossbar"),
    };
    solids["legBack"] = {
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      ...strutBetween(
        [0, middle, footZ],
        [0, thick, MEASURE.less(footZ, MEASURE.times(stand.back, middle))],
        thick,
      ),
    };
    solids["ledge"] = {
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: ledgeH, depth },
      at: [0, MEASURE.less(lowY, MEASURE.times(0.5, ledgeH)), MEASURE.times(0.5, depth)],
      drawing: dress("ledge"),
    };
  }

  const assembly = declareStandingBodies({
    base: "target",
    bodies: {
      target: {
        solids,
        solidGroups: divided ? [{
          index: "sector",
          count: {
            name: "sectors", value: form.sectors, least: 2, multipleOf: 2,
            reason: "Two colours alternate round a ring.",
          },
          even,
          odd,
        }] : [],
        sites: {
          face: {
            at: [0, middle, MEASURE.plus(depth, layer)],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: { type: "round", radius: faceR },
          },
        },
      },
    },
    totalKg: massKg,
  });
  if (form.numbers === null) return assembly;
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: {
        ...assembly.uses[assembly.base]!,
        draw: {
          family: "target",
          units: {},
          distinctLabels: [{ path: ["form", "numbers", "order"], values: form.numbers.order }],
        },
      },
    },
  };
}
