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

const { plus, less, times, sine, cosine } = MEASURE;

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

  const semiBreadth: Measure = { dimension: "necklaceSemiBreadth" };
  const semiDepth: Measure = { dimension: "necklaceSemiDepth" };
  const discR: Measure = times(0.5, disc);
  const holdDeg: Measure = less(hold, 90);
  const holdX: Measure = times(cosine(holdDeg), semiBreadth);
  const holdZ: Measure = plus(semiDepth, times(sine(holdDeg), semiDepth));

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

  const clasp: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const closing = form.clasp;
  if (closing !== null) {
    const bodyR: Measure = times(closing.body, claspLength);
    const gateR: Measure = times(closing.gate, claspLength);
    const gateLen: Measure = times(Math.abs(closing.tip - closing.hinge), claspLength);
    const gateMidX: Measure = times(0.5 * (closing.hinge + closing.tip), claspLength);
    clasp["claspBody"] = rodPiece(bodyR, claspLength, {
      matter: "steel",
      color: loopColor,
      turn: OBJECT_TURNS.Y_TO_POS_X,
    });
    clasp["claspGate"] = rodPiece(gateR, gateLen, {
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

  const inner: IAutoMoviePartAssembly = declareObjectPart({
    kg: kg === undefined ? undefined : "allocated",
    pieces: dressPieces(pieces, NECKLACE_DRESS),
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

  // Only the loop needs the ellipse solution. The clasp turns in the
  // necklace's own frame and shares the measured mass with that loop.
  return declareObjectPart({
    kg,
    pieces: dressPieces(clasp, NECKLACE_DRESS),
    moves,
    components: {
      body: {
        part: {
          part: inner,
          bindings: {
            necklaceLength: length,
            necklaceBreadth: breadth,
          },
          draw: {
            family: kind === "chain" ? "necklace" : "neckMedal",
            units: {
              necklaceLength: "m",
              necklaceBreadth: "m",
              necklaceSemiBreadth: "m",
              necklaceSemiDepth: "m",
            },
            laws: {
              necklaceSemiBreadth: {
                operator: "*",
                left: 0.5,
                right: { dimension: "necklaceBreadth" },
              },
              necklaceSemiDepth: {
                type: "solve",
                measure: {
                  outline: [
                    {
                      center: { x: 0, y: 0 },
                      radii: {
                        x: { dimension: "necklaceSemiBreadth" },
                        y: { dimension: "necklaceSemiDepth" },
                      },
                      from: 0,
                      to: 360,
                    },
                  ],
                },
                value: { dimension: "necklaceLength" },
                // No ellipse is shorter than four times one of its semi-axes.
                minimum: 0,
                maximum: {
                  operator: "*",
                  left: 0.25,
                  right: { dimension: "necklaceLength" },
                },
              },
            },
          },
        },
        sites: Object.fromEntries(Object.keys(inner.sites ?? {}).map((id) => [id, id])),
      },
    },
  });
}
