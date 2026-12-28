import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HAIR_CARE_COLORS } from "../hair-care/HAIR_CARE_COLORS";
import { paddleColumnFit } from "../hair-care/paddleColumnFit";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { composedTurn } from "../object-parts/composedTurn";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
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
  const columns = field.map((count, index) => {
    const x = scaled<string>(
      field.length === 1 ? 0 : form.field * (index / (field.length - 1) - 0.5),
      headWidth,
    );
    const reach = scaled<string>((count - 1) / 2, spacing);
    return { count, x, start: scaled<string>(-1, reach), end: sum<string>(reach, pin) };
  });
  const last: number = columns.length - 1;
  // One edge round the outer bristles, up the columns and back.
  const edge = (up: 1 | -1) =>
    columns.flatMap(({ end: rim, x }, index) => {
      const y: Measure = scaled<string>(up, rim);
      return [
        ...(index === 0 ? [{ x: difference<string>(x, pin), y }] : []),
        ...(index > 0 && index < last ? [{ x, y }] : []),
        ...(index === last ? [{ x: sum<string>(x, pin), y }] : []),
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
            x: scaled<string>(form.cushion / 2, quantity("headWidth")),
            y: scaled<string>(form.dome, quantity("headThickness")),
            z: scaled<string>(form.cushion / 2, quantity("headLength")),
          },
        },
      },
      // One solid stands for the field, as heavy as its bristles, which high detail shows.
      bristles: {
        matter: "plastic",
        color: colors.bristle,
        stock: {
          count: field.reduce((left, right) => left + right, 0),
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
      grip: bodyGrip([0, axis, scaled<string>(0.5, handleLength)], "z+y", handleLength, half, {
        matter: "plastic",
      }),
      bristleFace: {
        at: [0, sum<string>(seat, tall), middle],
        surface: {
          type: "rectangle",
          width: scaled<string>(form.field, headWidth),
          depth: scaled<string>(form.face, headLength),
        },
        matter: "plastic",
      },
    },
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
  const span: Measure = scaled<string>(form.last - form.first, headLength);
  const row: Measure = sum<string>(span, scaled<string>(2, pin));
  // Butt and first ring touch the ground. With `far` from the middle of the round butt to
  // that ring, far sin(p) - reach cos(p) = -half gives the way p the brush rises.
  const far: Measure = difference<string>(
    sum<string>(handleLength, scaled<string>(form.first, headLength)),
    sum<string>(half, pin),
  );
  const rise: Measure = difference<string>(
    { function: "atan", of: quotient<string>(reach, far) },
    {
      function: "asin",
      of: quotient<string>(half, {
        function: "sqrt",
        of: sum<string>(product<string>(far, far), product<string>(reach, reach)),
      }),
    },
  );
  const { place, turn, rod } = risingAxis(half, rise);
  return declareObjectPart({
    kg,
    pieces: {
      handle: {
        matter: "plastic",
        color: colors.handle,
        kgPerM3: HOLLOW.moulding,
        ...handleBar(handleWidth, handleThickness, difference<string>(handleLength, half)),
        at: place(half),
        turn,
      },
      barrel: rodPiece(barrel, headLength, {
        matter: "wood",
        color: colors.barrel,
        kgPerM3: HOLLOW.barrel,
        at: place(middle),
        turn: rod,
      }),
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
            at: place(
              sum<string>(handleLength, scaled<string>((form.first + form.last) / 2, headLength)),
            ),
            turn: rod,
          },
        ),
        stock: { count: rings * around, shape: { type: "cylinder", radius: pin, height: tall } },
        drawing: {
          type: "finish",
          bodies: [{
            at: { y: [0, rings === 1 ? 0 : scaled<string>(-0.5, span)] },
            repeat: {
              type: "row",
              count: rings,
              step: { y: [0, rings === 1 ? 0 : scaled<string>(1 / (rings - 1), span)] },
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
      grip: {
        at: place(scaled<string>(0.5, handleLength)),
        turn: composedTurn(turn, BAR_LAYS["z+y"].site),
        surface: { type: "span", length: handleLength, radius: half },
        matter: "plastic",
      },
      bristleFace: {
        at: place(middle, reach),
        turn,
        surface: { type: "rectangle", width: size.headWidth, depth: headLength },
        matter: "plastic",
      },
    },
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
