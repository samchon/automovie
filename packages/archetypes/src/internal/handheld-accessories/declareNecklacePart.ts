import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { NECKLACE_DRESS } from "./NECKLACE_DRESS";
import { NECKLACE_FORMS } from "./NECKLACE_FORMS";
import { NECKLACE_SIZES } from "./NECKLACE_SIZES";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Solve semi-depth `b` of an ellipse with semi-breadth `a` and perimeter `p` (Ramanujan). */
function solveSemiDepth(a: number, p: number): number {
  let lo: number = 1e-4;
  let hi: number = Math.max(lo, 0.25 * p);
  for (let i: number = 0; i < 32; ++i) {
    const mid: number = 0.5 * (lo + hi);
    const h: number = ((a - mid) * (a - mid)) / ((a + mid) * (a + mid));
    const perim: number = Math.PI * (a + mid) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    if (perim < p) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/** An elliptical necklace lying in XZ with its back at the origin and pendant toward `+Z`. */
export function declareNecklacePart(
  params: AutoMovieArchetypeNecklace.IPartParams,
  reference: typeof AutoMovieArchetypeNecklace.BANDS,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeNecklace.Kind = params.kind ?? "chain";
  const form: AutoMovieArchetypeNecklace.IForm = { ...NECKLACE_FORMS[kind], ...params.form };
  const bands = reference[kind];
  const sizes = NECKLACE_SIZES[kind];
  const { size, kg } = ownSizes(
    {
      length: publishedSize(bands.length),
      breadth: publishedSize(bands.breadth),
      disc: publishedSize(bands.disc),
      mass: publishedSize(bands.mass),
      thread: sizes.thread!,
      hold: sizes.hold!,
      discThickness: sizes.discThickness!,
      claspLength: sizes.claspLength ?? 0.012,
    },
    params,
  );
  const loopColor: string = params.colors?.loop ?? form.color;
  const pendantColor: string = params.colors?.pendant ?? form.pendant;
  const matter = form.material === "fabric" ? "fabric" : "steel";
  const { length, breadth, disc, thread, hold, discThickness, claspLength } = size;

  const semiBreadth: Measure = times(0.5, breadth);
  const semiDepth: Measure =
    typeof length === "number" && typeof breadth === "number"
      ? solveSemiDepth(0.5 * breadth, length)
      : less(times(1 / Math.PI, length), semiBreadth);
  const discR: Measure = times(0.5, disc);
  const holdDeg: number = typeof hold === "number" ? hold : sizes.hold!;
  const holdRad: number = ((holdDeg - 90) * Math.PI) / 180;
  const holdX: Measure = times(Math.cos(holdRad), semiBreadth);
  const holdZ: Measure = plus(semiDepth, times(Math.sin(holdRad), semiDepth));

  const pieces: Record<string, IObjectPart.IPiece> = {
    loop: {
      shape: {
        type: "path",
        radius: thread,
        closed: true,
        points: [
          {
            center: { x: 0, y: 0 },
            radii: { x: semiBreadth, y: semiDepth },
            from: -90,
            to: 270,
            segments: 24,
          },
        ],
      },
      matter,
      volume: product<string>(Math.PI, thread, thread, length),
      color: loopColor,
      at: [0, 0, semiDepth],
      turn: tilted("x", 90),
      ...(params.matter !== undefined ? { yields: { type: "cord", matter: params.matter } } : {}),
    },
    pendant: rodPiece(discR, discThickness, {
      matter: "steel",
      color: pendantColor,
      at: [0, 0, plus(times(2, semiDepth), discR)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
  };

  const moves: Record<string, IObjectPart.IMove> = {};
  const closing = form.clasp;
  if (closing !== null) {
    const bodyR: Measure = times(closing.body, claspLength);
    const gateR: Measure = times(closing.gate, claspLength);
    const gateLen: Measure = times(Math.abs(closing.tip - closing.hinge), claspLength);
    const gateMidX: Measure = times(0.5 * (closing.hinge + closing.tip), claspLength);
    pieces["claspBody"] = rodPiece(bodyR, claspLength, {
      matter: "steel",
      color: loopColor,
      turn: OBJECT_TURNS.Y_TO_POS_X,
    });
    pieces["claspGate"] = rodPiece(gateR, gateLen, {
      matter: "steel",
      color: loopColor,
      at: [gateMidX, bodyR, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "clasp",
    });
    moves["clasp"] = {
      type: "hinge",
      at: [times(closing.hinge, claspLength), bodyR, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      range: [0, closing.opening],
    };
  }

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, NECKLACE_DRESS),
    moves,
    sites: {
      wear: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter,
      },
      face: {
        at: [0, 0, plus(times(2, semiDepth), discR)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: discR },
        matter: "steel",
      },
      mouth: {
        at: [0, 0, thread],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: less(breadth, times(2, thread)),
          depth: less(times(2, semiDepth), times(2, thread)),
        },
        matter,
      },
      leftGrip: {
        at: [holdX, 0, holdZ],
        surface: { type: "span", length: times(2, thread), radius: thread },
        matter,
      },
      rightGrip: {
        at: [times(-1, holdX), 0, holdZ],
        surface: { type: "span", length: times(2, thread), radius: thread },
        matter,
      },
    },
  });
}
