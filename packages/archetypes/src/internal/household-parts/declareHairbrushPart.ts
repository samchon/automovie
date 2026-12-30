import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HAIR_CARE_COLORS } from "../hair-care/HAIR_CARE_COLORS";
import { bristleStation } from "../hair-care/bristleStation";
import { paddleColumnFit } from "../hair-care/paddleColumnFit";
import { paddleCounts } from "../hair-care/paddleCounts";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { risingAxis } from "../object-parts/risingAxis";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Estimated bristles: their radius in metres, and how many where the author counts none. */
const BRISTLES = {
  radius: 0.001,
  field: [5, 7, 9, 9, 9, 7, 5],
  rings: 8,
  round: 12,
} as const;

/** Hollow mouldings and a vented barrel as a whole, kilograms per cubic metre. Estimates. */
const HOLLOW = { moulding: 500, barrel: 300 } as const;

/** A hairbrush along `+Z` from the butt of its handle, which is at the origin. */
export function declareHairbrushPart(
  params: AutoMovieArchetypeHairCare.IPaddlePartParams | AutoMovieArchetypeHairCare.IRoundPartParams,
  reference: typeof AutoMovieArchetypeHairCare.REFERENCE,
  builds: {
    readonly paddle: typeof AutoMovieArchetypeHairCare.PADDLE_BUILD;
    readonly round: typeof AutoMovieArchetypeHairCare.ROUND_BUILD;
  },
): IAutoMoviePartAssembly {
  return params.head === "round"
    ? roundBrush(params, reference.round, builds.round)
    : paddleBrush(params, reference.hairbrush, builds.paddle);
}

/** A paddle on its back with its bristles up. */
function paddleBrush(
  params: AutoMovieArchetypeHairCare.IPaddlePartParams,
  reference: (typeof AutoMovieArchetypeHairCare.REFERENCE)["hairbrush"],
  stock: typeof AutoMovieArchetypeHairCare.PADDLE_BUILD,
): IAutoMoviePartAssembly {
  const { head: _head, ...sizes } = reference;
  const form = { ...stock, ...params.build };
  const colors = { ...HAIR_CARE_COLORS.paddle, ...params.colors };
  const { size, kg } = ownSizes(sizes, params, [
    params.build,
    params.bristleRadius,
    params.bristleSpacing,
    params.bristleField,
  ]);
  const { handleLength, handleWidth, handleThickness, headLength, headWidth, headThickness } = size;
  const field: readonly number[] = params.bristleField ?? BRISTLES.field;
  const pin: Measure = params.bristleRadius ?? BRISTLES.radius;
  const spacing: Measure = params.bristleSpacing ?? scaled<string>(0.08, headLength);
  const half: Measure = scaled<string>(0.5, handleThickness);
  // The thicker of handle and head lies on the ground.
  const axis: Measure = larger<string>(half, scaled<string>(0.5, headThickness));
  const seat: Measure = sum<string>(axis, scaled<string>(0.5, headThickness));
  const middle: Measure = sum<string>(handleLength, scaled<string>(0.5, headLength));
  const dome: Measure = scaled<string>(form.dome, headThickness);
  const tall: Measure = sum<string>(sum<string>(dome, size.bristleLength), pin);
  const neck: Measure = sum<string>(handleLength, scaled<string>(form.neck, headLength));
  const [side, end]: readonly [Measure, Measure] = [
    scaled<string>(0.5, headWidth),
    scaled<string>(0.5, headLength),
  ];
  const bristle = bristleBody(pin, tall);
  const stations = bristleStation(field.length);
  const columns = field.map((count, index) => {
    const x = scaled<string>(scaled<never>(form.field, stations.at(index)), headWidth);
    const reach = scaled<string>(scaled<never>(0.5, difference<never>(count, 1)), spacing);
    return { count, x, start: scaled<string>(-1, reach), end: sum<string>(reach, pin) };
  });
  // Both sides of a lone column belong to the outline.
  const edge = (up: 1 | -1) =>
    columns.flatMap((column) => {
      const { end: rim, x } = column;
      const y: Measure = scaled<string>(up, rim);
      const left = column === columns[0];
      const right = column === columns.at(-1);
      return [
        ...(left ? [{ x: difference<string>(x, pin), y }] : []),
        ...(!left && !right ? [{ x, y }] : []),
        ...(right ? [{ x: sum<string>(x, pin), y }] : []),
      ];
    });
  const moulded = { matter: "plastic", kgPerM3: HOLLOW.moulding } as const;
  return declareObjectPart({
    kg,
    pieces: {
      handle: {
        ...moulded,
        color: colors.handle,
        ...handleBar(handleWidth, handleThickness, difference<string>(neck, half)),
        at: [0, axis, half],
      },
      head: {
        ...moulded,
        color: colors.head,
        at: [0, axis, middle],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        shape: {
          type: "extrusion",
          outer: [{ center: { x: 0, y: 0 }, radii: { x: side, y: end }, from: 0, to: 360 }],
          depth: headThickness,
        },
      },
      // Half of the cushion is in the head.
      cushion: {
        matter: "rubber",
        color: colors.cushion,
        at: [0, seat, middle],
        sizing: {
          draw: {
            family: "hairCare",
            units: { headWidth: "m", headThickness: "m", headLength: "m", bristleSpacing: "m" },
            limits: { bristleSpacing: authoredLimit("m", "Bristles stand apart along a column.") },
            constraints: [paddleColumnFit(form.cushion, field)],
          },
          bindings: { headWidth, headThickness, headLength, bristleSpacing: spacing },
        },
        shape: {
          type: "ellipsoid",
          radii: {
            x: scaled<string>(scaled<never>(0.5, form.cushion), quantity("headWidth")),
            y: scaled<string>(form.dome, quantity("headThickness")),
            z: scaled<string>(scaled<never>(0.5, form.cushion), quantity("headLength")),
          },
        },
      },
    },
    sites: {
      grip: bodyGrip([0, axis, scaled<string>(0.5, handleLength)], "z+y", handleLength, half, {
        matter: "plastic",
      }),
    },
    groups: paddleCounts(field).reduceRight<IObjectPart.IGroupBody>(
      (atFirst, count, index) => ({ groups: [{ index: `field${index}`, count, atFirst }] }),
      {
        pieces: {
          // One solid stands for the field, as heavy as its bristles, which high detail shows.
          bristles: {
            matter: "plastic",
            color: colors.bristle,
            stock: {
              count: field.reduce<Measure>((left, right) => sum<string>(left, right), 0),
              shape: { type: "cylinder", radius: pin, height: tall },
            },
            at: [0, sum<string>(seat, scaled<string>(0.5, tall)), middle],
            turn: OBJECT_TURNS.Y_TO_POS_Z,
            shape: { type: "extrusion", outer: [...edge(1), ...edge(-1).reverse()], depth: tall },
            drawing: {
              type: "finish",
              bodies: columns.map(({ count, x, start }) => ({
                ...bristle,
                at: { x: [0, x], y: [0, start] },
                repeat: { type: "row", count, step: { y: [0, spacing] } },
              })),
            },
          },
        },
        sites: {
          bristleFace: {
            at: [0, sum<string>(seat, tall), middle],
            surface: {
              type: "rectangle",
              width: stations.width<string>(scaled<string>(form.field, headWidth), pin),
              depth: scaled<string>(form.face, headLength),
            },
            matter: "plastic",
          },
        },
      },
    ).groups,
  });
}

/** A round brush on its butt and the bristles of its first ring, its barrel rising toward `+Z`. */
function roundBrush(
  params: AutoMovieArchetypeHairCare.IRoundPartParams,
  reference: (typeof AutoMovieArchetypeHairCare.REFERENCE)["round"],
  stock: typeof AutoMovieArchetypeHairCare.ROUND_BUILD,
): IAutoMoviePartAssembly {
  const { head: _head, ...sizes } = reference;
  const form = { ...stock, ...params.build };
  const colors = { ...HAIR_CARE_COLORS.round, ...params.colors };
  const { size, kg } = ownSizes(sizes, params, [
    params.build,
    params.bristleRadius,
    params.rings,
    params.ringBristles,
  ]);
  const { handleLength, handleWidth, handleThickness, headLength } = size;
  const rings: number = params.rings ?? BRISTLES.rings;
  const around: number = params.ringBristles ?? BRISTLES.round;
  const pin: Measure = params.bristleRadius ?? BRISTLES.radius;
  const half: Measure = scaled<string>(0.5, handleThickness);
  const barrel: Measure = scaled<string>(0.5, size.headWidth);
  const root: Measure = scaled<string>(form.root, barrel);
  const reach: Measure = sum<string>(barrel, size.bristleLength);
  const tall: Measure = difference<string>(reach, root);
  const middle: Measure = sum<string>(handleLength, scaled<string>(0.5, headLength));
  const span: Measure = scaled<string>(difference<never>(form.last, form.first), headLength);
  // An isolated ring is centred. With several rings the pitch spans the
  // distance between the first and last stations of the barrel.
  const centre: Measure = sum<string>(
    handleLength,
    scaled<string>(scaled<never>(0.5, sum<never>(form.first, form.last)), headLength),
  );
  const stations = bristleStation(rings);
  const first = scaled<string>(stations.at(0), span);
  const length = scaled<string>(stations.span, span);
  const pitch = scaled<string>(stations.step, span);
  const row: Measure = sum<string>(length, scaled<string>(2, pin));
  // Contact is on the lower, near edge of the first bristle ring.
  const far: Measure = difference<string>(
    sum<string>(centre, first),
    sum<string>(half, pin),
  );
  const { fixed, place } = risingAxis(half, [0, scaled<string>(-1, reach), far]);
  return declareObjectPart({
    kg,
    fixed,
    pieces: {
      handle: {
        matter: "plastic",
        color: colors.handle,
        kgPerM3: HOLLOW.moulding,
        ...handleBar(handleWidth, handleThickness, difference<string>(handleLength, half)),
        ...place(half),
      },
      barrel: rodPiece(barrel, headLength, {
        matter: "wood",
        color: colors.barrel,
        kgPerM3: HOLLOW.barrel,
        ...place(middle),
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
    },
    sites: {
      grip: {
        ...place(scaled<string>(0.5, handleLength)),
        turn: BAR_LAYS["z+y"].site,
        surface: { type: "span", length: handleLength, radius: half },
        matter: "plastic",
      },
    },
    groups: [
      { name: "rings", value: rings, least: 1, reason: "A round brush needs at least one ring." },
      { name: "ringBristles", value: around, least: 1, reason: "A ring needs a pin." },
    ].reduceRight<IObjectPart.IGroupBody>(
      (atFirst, count, index) => ({ groups: [{ index: `field${index}`, count, atFirst }] }),
      {
        pieces: {
          // One solid stands for the rings, as heavy as their bristles, which high detail shows.
          bristles: {
            ...turnedPiece(
              [
                { y: scaled<string>(-0.5, row), radius: reach, bore: root },
                { y: scaled<string>(0.5, row), radius: reach, bore: root },
              ],
              {
                matter: "plastic",
                color: colors.bristle,
                ...place(centre),
                turn: OBJECT_TURNS.Y_TO_POS_Z,
              },
            ),
            stock: { count: scaled<never>(rings, around), shape: { type: "cylinder", radius: pin, height: tall } },
            drawing: {
              type: "finish",
              bodies: [{
                at: { y: [0, first] },
                repeat: {
                  type: "row",
                  count: rings,
                  step: { y: [0, pitch] },
                },
                form: {
                  type: "finish",
                  bodies: [{
                    ...bristleBody(pin, tall),
                    // The first bristle of each ring points to the ground.
                    at: { z: [0, scaled<string>(0.5, sum<string>(root, reach))] },
                    repeat: { type: "round", count: around },
                  }],
                },
              }],
            },
          },
        },
        sites: {
          bristleFace: {
            ...place(centre, reach),
            surface: { type: "rectangle", width: size.headWidth, depth: row },
            matter: "plastic",
          },
        },
      },
    ).groups,
  });
}

/** An oval bar along `+Z` from the middle of its round butt, as long as `length`. */
function handleBar(
  width: Measure,
  thickness: Measure,
  length: Measure,
): Pick<IObjectPart.IPiece, "shape"> {
  const [across, along]: readonly [Measure, Measure] = [
    scaled<string>(0.5, width),
    scaled<string>(0.5, thickness),
  ];
  return {
    shape: {
      type: "oval",
      across,
      along,
      from: { part: null },
      to: { part: null, offset: { z: length } },
      start: along,
    },
  };
}

/** A bevelled bristle along local Z. Finish sizes are half lengths in metres. */
function bristleBody(radius: Measure, length: Measure) {
  return {
    size: { x: [0, radius], y: [0, radius], z: [0, scaled<string>(0.5, length)] },
    form: { type: "block", unit: "x", edge: 0.3, cut: true },
  } as const;
}
